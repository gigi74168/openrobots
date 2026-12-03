/* Ressource Lovelace /local/aerobot-joystick-card.js (module). */
class AerobotJoystickCard extends HTMLElement {
  setConfig(config) {
    this._finish();
    this._config = {
      service: "esphome.aerobot_drive_xy",
      manual_service: "esphome.aerobot_manual_mode",
      rate_ms: 100,
      title: "Manette Aérobot",
      ...config,
    };
    if (!this._root) {
      this._root = this.attachShadow({ mode: "open" });
      this._root.innerHTML = `
        <style>
          ha-card { padding: 12px; text-align: center; }
          .pad { position: relative; width: 220px; height: 220px; margin: 8px auto; border-radius: 50%;
                 background: var(--secondary-background-color, #eee); touch-action: none; user-select: none; }
          .knob { position: absolute; width: 70px; height: 70px; border-radius: 50%; left: 75px; top: 75px;
                  background: var(--primary-color, #03a9f4); opacity: .85; pointer-events: none; }
          .hint { font-size: 12px; color: var(--secondary-text-color); }
          button { margin: 4px; padding: 6px 12px; }
        </style>
        <ha-card>
          <div class="pad"><div class="knob"></div></div>
          <div class="hint">Maintiens et glisse. Relâcher arrête le robot.</div>
          <button type="button">Quitter le mode manuel</button>
        </ha-card>`;
      this._pad = this._root.querySelector(".pad");
      this._knob = this._root.querySelector(".knob");
      this._pad.addEventListener("pointerdown", (event) => this._start(event));
      this._pad.addEventListener("pointermove", (event) => {
        if (event.pointerId === this._gesture?.id) this._move(event);
      });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        this._pad.addEventListener(type, (event) => {
          if (event.pointerId === this._gesture?.id) this._finish();
        });
      }
      this._root.querySelector("button").addEventListener("click", () => {
        if (this._gesture) this._finish();
        else this._disable(this._config.manual_service);
      });
      this._onBlur = () => this._finish();
      this._onVisibility = () => { if (document.hidden) this._finish(); };
      if (this.isConnected) this._listen();
    }
    this._root.querySelector("ha-card").header = this._config.title;
  }

  connectedCallback() {
    if (this._onBlur) this._listen();
  }

  _listen() {
    window.addEventListener("blur", this._onBlur);
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  disconnectedCallback() {
    if (!this._onBlur) return;
    this._finish();
    window.removeEventListener("blur", this._onBlur);
    document.removeEventListener("visibilitychange", this._onVisibility);
  }

  set hass(hass) {
    this._hass = hass;
    if (hass.connected === false) this._finish();
  }

  async _start(event) {
    if (this._gesture || this._arming || this._stopping || !this._hass || event.button !== 0) return;
    this._pad.setPointerCapture(event.pointerId);
    const gesture = { id: event.pointerId, config: this._config, inFlight: false };
    this._gesture = gesture;
    this._move(event);
    this._arming = true;
    try {
      await this._call(gesture.config.manual_service, { enable: true });
    } catch (error) {
      if (this._gesture === gesture) this._finish();
      return;
    } finally {
      this._arming = false;
    }
    if (this._gesture !== gesture) {
      this._disable(gesture.config.manual_service);
      return;
    }
    this._send(gesture);
    const rate = Math.min(150, Math.max(50, Number(gesture.config.rate_ms) || 100));
    gesture.timer = setInterval(() => this._send(gesture), rate);
  }

  _move(event) {
    const rect = this._pad.getBoundingClientRect();
    let x = event.clientX - rect.left - 110;
    let y = event.clientY - rect.top - 110;
    const scale = Math.max(1, Math.hypot(x, y) / 75);
    x /= scale;
    y /= scale;
    this._knob.style.left = `${75 + x}px`;
    this._knob.style.top = `${75 + y}px`;
    this._gesture.turn = +(-x / 75).toFixed(2);
    this._gesture.forward = +(-y / 75).toFixed(2);
  }

  async _send(gesture) {
    if (this._gesture !== gesture || gesture.inFlight) return;
    gesture.inFlight = true;
    try {
      await this._call(gesture.config.service, { forward: gesture.forward, turn: gesture.turn });
    } catch (error) {
      if (this._gesture === gesture) this._finish();
    } finally {
      gesture.inFlight = false;
    }
  }

  _finish() {
    const gesture = this._gesture;
    if (!gesture) return;
    this._gesture = null;
    clearInterval(gesture.timer);
    this._knob.style.left = "75px";
    this._knob.style.top = "75px";
    if (this._pad.hasPointerCapture(gesture.id)) this._pad.releasePointerCapture(gesture.id);
    // Le firmware met les roues à zéro et quitte Safe. Le watchdog couvre une perte réseau.
    this._disable(gesture.config.manual_service);
  }

  async _disable(service) {
    if (!this._hass || this._stopping) return;
    this._stopping = true;
    try {
      await this._call(service, { enable: false });
    } catch (error) {
      // Le watchdog arrête le robot si Home Assistant est injoignable.
    } finally {
      this._stopping = false;
    }
  }

  _call(service, data) {
    const [domain, name] = service.split(".");
    return this._hass.callService(domain, name, data);
  }

  getCardSize() { return 5; }
}
customElements.define("aerobot-joystick-card", AerobotJoystickCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "aerobot-joystick-card", name: "Aérobot joystick", description: "Manette virtuelle pour Aérobot" });
