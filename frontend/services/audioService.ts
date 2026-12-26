class ChakraAudioSynth {
  private ctx: AudioContext | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscBinaural: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private oscDrone: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private currentFrequency = 0;
  private volumeLevel = 0.55;
  private droneActive = false;
  private ambientNatureActive = false;
  private ambientGain: GainNode | null = null;
  private ambientNoiseSource: AudioBufferSourceNode | null = null;
  private timerId: any = null;

  private initContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volumeLevel, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  public setVolume(val: number): void {
    this.volumeLevel = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volumeLevel, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volumeLevel;
  }

  public toggleDrone(enable: boolean): void {
    this.droneActive = enable;
    if (!this.isPlaying) return;

    if (enable) {
      this.startDrone();
    } else {
      this.stopDrone();
    }
  }

  public toggleAmbientRain(enable: boolean): void {
    this.ambientNatureActive = enable;
    if (enable) {
      this.startAmbientStream();
    } else {
      this.stopAmbientStream();
    }
  }

  private startAmbientStream(): void {
    this.initContext();
    if (!this.ctx || !this.masterGain || this.ambientNoiseSource) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    // Pink noise approximation for gentle healing stream
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    this.ambientNoiseSource = this.ctx.createBufferSource();
    this.ambientNoiseSource.buffer = noiseBuffer;
    this.ambientNoiseSource.loop = true;

    // Soft lowpass filter to mimic warm temple water
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, this.ctx.currentTime);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.ambientGain.gain.exponentialRampToValueAtTime(0.045, this.ctx.currentTime + 1.8);

    this.ambientNoiseSource.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    this.ambientNoiseSource.start();
  }

  private stopAmbientStream(): void {
    if (!this.ctx || !this.ambientGain || !this.ambientNoiseSource) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    setTimeout(() => {
      try {
        this.ambientNoiseSource?.stop();
        this.ambientNoiseSource?.disconnect();
        this.ambientGain?.disconnect();
      } catch (e) {}
      this.ambientNoiseSource = null;
      this.ambientGain = null;
    }, 650);
  }

  private startDrone(): void {
    if (!this.ctx || !this.masterGain || this.oscDrone) return;
    const now = this.ctx.currentTime;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.001, now);
    this.droneGain.gain.exponentialRampToValueAtTime(0.09, now + 2);
    this.droneGain.connect(this.masterGain);

    // Deep cosmic Om 136.1Hz Om fundamental
    this.oscDrone = this.ctx.createOscillator();
    this.oscDrone.type = 'triangle';
    this.oscDrone.frequency.setValueAtTime(136.1, now);
    this.oscDrone.connect(this.droneGain);
    this.oscDrone.start(now);
  }

  private stopDrone(): void {
    if (!this.ctx || !this.oscDrone || !this.droneGain) return;
    const now = this.ctx.currentTime;
    this.droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    setTimeout(() => {
      try {
        this.oscDrone?.stop();
        this.oscDrone?.disconnect();
        this.droneGain?.disconnect();
      } catch (e) {}
      this.oscDrone = null;
      this.droneGain = null;
    }, 850);
  }

  public playSolfeggio(frequency: number, binauralOffset = 4, withDrone = false): void {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    if (this.isPlaying) {
      this.stop();
    }

    this.currentFrequency = frequency;
    const now = this.ctx.currentTime;

    // Master Tone Gain with smooth gentle fade-in
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.setValueAtTime(0.001, now);
    this.gainNode.gain.exponentialRampToValueAtTime(0.18, now + 1.2);
    this.gainNode.connect(this.masterGain);

    // 1. Primary Pure Solfeggio Sine
    this.oscPrimary = this.ctx.createOscillator();
    this.oscPrimary.type = 'sine';
    this.oscPrimary.frequency.setValueAtTime(frequency, now);
    this.oscPrimary.connect(this.gainNode);
    this.oscPrimary.start(now);

    // 2. Binaural Beat Offset (Alpha / Theta mind synchronization)
    this.oscBinaural = this.ctx.createOscillator();
    this.oscBinaural.type = 'sine';
    this.oscBinaural.frequency.setValueAtTime(frequency + binauralOffset, now);
    this.oscBinaural.connect(this.gainNode);
    this.oscBinaural.start(now);

    // 3. Singing Bowl Warm Overtone
    this.oscHarmonic = this.ctx.createOscillator();
    this.oscHarmonic.type = 'sine';
    this.oscHarmonic.frequency.setValueAtTime(frequency * 1.5, now);
    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.04, now);
    this.oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(this.gainNode);
    this.oscHarmonic.start(now);

    this.isPlaying = true;

    if (withDrone || this.droneActive) {
      this.startDrone();
    }
  }

  public stop(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }

    if (!this.ctx || !this.isPlaying) return;

    const now = this.ctx.currentTime;
    if (this.gainNode) {
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
      this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    }

    this.stopDrone();

    setTimeout(() => {
      try {
        this.oscPrimary?.stop();
        this.oscBinaural?.stop();
        this.oscHarmonic?.stop();
        this.oscPrimary?.disconnect();
        this.oscBinaural?.disconnect();
        this.oscHarmonic?.disconnect();
        this.gainNode?.disconnect();
      } catch (e) {}
      this.isPlaying = false;
      this.oscPrimary = null;
      this.oscBinaural = null;
      this.oscHarmonic = null;
      this.gainNode = null;
    }, 650);
  }

  public setTimer(minutes: number, onComplete?: () => void): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
    }
    this.timerId = setTimeout(() => {
      this.playBellChime();
      this.stop();
      if (onComplete) onComplete();
    }, minutes * 60 * 1000);
  }

  public strikeSingingBowl(frequency: number): void {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const strikeGain = this.ctx.createGain();
    strikeGain.gain.setValueAtTime(0.35, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
    strikeGain.connect(this.masterGain);

    // Fundamental note + resonant partials
    const partials = [1, 1.52, 2.76, 4.02];
    partials.forEach((mult, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      pGain.gain.setValueAtTime(1 / (idx + 1.2), now);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency * mult, now);
      osc.connect(pGain);
      pGain.connect(strikeGain);

      osc.start(now);
      osc.stop(now + 4.6);
    });
  }

  public playBellChime(): void {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.28, now);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    bellGain.connect(this.masterGain);

    const bellOsc1 = this.ctx.createOscillator();
    bellOsc1.type = 'sine';
    bellOsc1.frequency.setValueAtTime(528, now); // Love / Transformation
    bellOsc1.connect(bellGain);

    const bellOsc2 = this.ctx.createOscillator();
    bellOsc2.type = 'sine';
    bellOsc2.frequency.setValueAtTime(1056, now); // Octave
    bellOsc2.connect(bellGain);

    bellOsc1.start(now);
    bellOsc2.start(now);
    bellOsc1.stop(now + 3.5);
    bellOsc2.stop(now + 3.5);
  }

  public getStatus() {
    return {
      isPlaying: this.isPlaying,
      frequency: this.currentFrequency,
      volume: this.volumeLevel,
      droneActive: this.droneActive,
      ambientActive: this.ambientNatureActive
    };
  }
}

export const chakraSynth = new ChakraAudioSynth();
