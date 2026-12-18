import { compose } from '../film/score.js';

// Use local stereo audio for an instant start, including in the offline
// edition. Only synthesize in a worker when AAC decoding is unavailable.
const music=new URL('../film/winter.aac',import.meta.url).href;
async function loadScore(){
  try{
    const bytes=await (await fetch(music)).arrayBuffer();
    const decoder=new OfflineAudioContext(2,1,48000);
    const track=await decoder.decodeAudioData(bytes);
    if(track.duration>=17.95)return track;
  }catch{}
  return printScore();
}

function printScore(){
  return new Promise(resolve=>{
    let worker,url;
    function finish(result){
      worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      resolve(result);
    }
    try{
      const script=`const {left,right,sr}=(${compose.toString()})();
        postMessage({left,right,sr},[left.buffer,right.buffer]);`;
      url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=event=>finish(event.data);
      worker.onerror=event=>{event.preventDefault();finish(null);};
      worker.onmessageerror=()=>finish(null);
    }catch{finish(null);}
  });
}

export function createStoryScore(){
  const Context=window.AudioContext||window.webkitAudioContext;
  let audio,buffer,parts,voice,ready,enabled=false,time=0;

  // Keep the decoded stereo buffer across pauses and replays. Sources, on
  // the other hand, are one-shot and always start at the live scene time.
  function release(){
    if(!voice)return;
    const {source,volume}=voice;
    voice=null;
    const now=audio.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0,now,.004);
    source.stop(now+.025);
  }
  function stop(){
    enabled=false;
    if(voice)release();
    else audio?.suspend().catch(()=>{});
  }
  function align(){
    if(!enabled||audio?.state!=='running'||(!parts&&!buffer))return;
    if(voice&&Math.abs(audio.currentTime-voice.origin-time)<.14)return;
    try{
      if(!buffer){
        buffer=audio.createBuffer(2,parts.left.length,parts.sr);
        buffer.copyToChannel(parts.left,0);
        buffer.copyToChannel(parts.right,1);
        parts=null;
      }
      release();
      if(time>=buffer.duration-.03)return;
      const now=audio.currentTime, end=now+buffer.duration-time;
      const source=audio.createBufferSource(),volume=audio.createGain();
      source.buffer=buffer;
      volume.gain.setValueAtTime(0,now);
      volume.gain.linearRampToValueAtTime(.53,now+.016);
      volume.gain.setValueAtTime(.53,Math.max(now+.016,end-.36));
      volume.gain.linearRampToValueAtTime(0,end);
      source.connect(volume).connect(audio.destination);
      source.onended=()=>{
        source.disconnect();volume.disconnect();
        if(voice?.source===source){voice=null;enabled=false;}
        if(!enabled)audio.suspend().catch(()=>{});
      };
      source.start(now,time);
      voice={source,volume,origin:now-time};
    }catch{stop();}
  }

  function prepare(){
    if(!Context)return Promise.resolve(false);
    return ready??=loadScore().then(result=>{
      if(!result){stop();return false;}
      if(result.duration)buffer=result;
      else parts=result;
      align();
      return true;
    });
  }
  return {
    prepare,
    play(t){
      if(!Context)return;
      time=t;
      try{
        audio??=new Context();
        enabled=true;
        prepare();
        audio.resume().then(align,stop);
      }catch{stop();}
    },
    sync(t){time=t;align();},
    stop
  };
}
