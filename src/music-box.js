// The five little phrases share an opening third, returning to the tonic at dawn.
const phrases=[
  [76,79,83,81,79,74],
  [74,77,81,84,83,79],
  [71,74,78,76,74,69],
  [72,76,79,83,81,86],
  [76,79,84,83,79,72]
];
const beats=[0,.38,.8,1.52,1.89,2.69];

export function createMusicBox(){
  // Constructed only by the sound button's user gesture.
  const audio=new AudioContext();
  const master=audio.createGain();
  master.gain.value=.44;
  master.connect(audio.destination);
  const voices=new Set();
  function release(){
    for(const voice of voices)voice.gain.setTargetAtTime(0,audio.currentTime,.032);
    voices.clear();
  }
  function note(midi,delay,level){
    const start=audio.currentTime+delay;
    const pitch=440*2**((midi-69)/12);
    const voice=audio.createGain();
    voice.connect(master);
    voices.add(voice);
    // A soft metal tine has a brief high partial and a longer fundamental.
    for(const [partial,strength,tail] of [[1,1,2.4],[2.01,.28,1.06],[4.08,.09,.36]]){
      const tone=audio.createOscillator(),env=audio.createGain();
      tone.frequency.value=pitch*partial;
      env.gain.setValueAtTime(.00001,start);
      env.gain.exponentialRampToValueAtTime(level*strength,start+.012);
      env.gain.exponentialRampToValueAtTime(.00001,start+tail);
      tone.connect(env).connect(voice);
      if(partial===1)tone.onended=()=>{voice.disconnect();voices.delete(voice);};
      tone.start(start);tone.stop(start+tail);
    }
  }
  const paper=audio.createBuffer(1,Math.floor(.77*audio.sampleRate),audio.sampleRate);
  const samples=paper.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const u=i/samples.length;
    const flutter=.78+.22*Math.sin(u*45+u*u*69);
    samples[i]=(Math.random()*2-1)*Math.sin(Math.PI*u)**1.6*flutter;
  }
  return {
    setEnabled(enabled){
      release();
      if(enabled)audio.resume().catch(()=>{});
      master.gain.setTargetAtTime(enabled?.44:0,audio.currentTime,.024);
    },
    playChapter(index){
      release();
      phrases[index].forEach((pitch,i)=>note(pitch,beats[i],i%2===0?.105:.076));
      note(phrases[index][0]-12,.024,.056);
    },
    turn(){
      release();
      const sheet=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
      sheet.buffer=paper;filter.type='bandpass';
      filter.frequency.setValueAtTime(680,audio.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2450,audio.currentTime+.54);
      volume.gain.value=.102;
      sheet.connect(filter).connect(volume).connect(master);sheet.start();
    },
    whistle(){
      // The short and long calls breathe at the same times as the two jets.
      for(const [delay,duration] of [[0,.23],[.33,.48]]){
        const t=audio.currentTime+delay,end=t+duration;
        const voice=audio.createGain(),gate=audio.createGain();
        voices.add(gate);voice.connect(gate).connect(master);
        voice.gain.setValueAtTime(0,t);
        voice.gain.linearRampToValueAtTime(1,t+.038);
        voice.gain.setValueAtTime(.86,end-.07);
        voice.gain.exponentialRampToValueAtTime(.001,end+.08);
        for(const [hz,level] of [[392,.082],[523,.052],[788,.022]]){
          const pipe=audio.createOscillator(),gain=audio.createGain();
          pipe.frequency.setValueAtTime(hz*.92,t);
          pipe.frequency.linearRampToValueAtTime(hz,t+.045);
          pipe.frequency.linearRampToValueAtTime(hz*1.012,end-.07);
          pipe.frequency.linearRampToValueAtTime(hz*.925,end+.04);
          gain.gain.value=level;
          pipe.connect(gain).connect(voice);
          if(hz===392)pipe.onended=()=>{gate.disconnect();voices.delete(gate);};
          pipe.start(t);pipe.stop(end+.09);
        }
        const steam=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
        steam.buffer=paper;filter.type='bandpass';filter.frequency.value=1900;gain.gain.value=.049;
        steam.connect(filter).connect(gain).connect(voice);
        steam.start(t,.17);steam.stop(end+.08);
      }
    },
    chime(pitch){
      note(pitch,0,.10);note(pitch+7,.132,.078);
    }
  };
}
