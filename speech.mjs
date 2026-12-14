// Local only. No audio leaves this page or its workers.
const url=file=>new URL("./speech/"+file,import.meta.url);
function append(text,words){
  for(const w of words||[]){
    if(text&&!w.join&&!w.text.startsWith("\n")&&!text.endsWith("\n"))text+=" ";
    text+=w.text;
  }
  return text;
}
export class Voice {
  constructor(){this.seq=0;this.clips=new Map()}
  activate(){
    if(!this.ctx||this.ctx.state==="closed"){
      this.ctx=new AudioContext();
      this.worklet=null;
    }
    return this.ctx.resume();
  }
  silence(){
    this.seq++;
    this.source?.stop();
    this.source=null;
  }
  // Cache only the decoded phrases actually used during this visit.
  async clip(name){
    if(!/^(start|checkout|partial|stop|test-order|test-bread|test-apple)$/.test(name))throw Error("Unknown clip");
    if(!this.clips.has(name)){
      const ctx=this.ctx;
      const loading=fetch(url("clips/"+name+".mp3"))
        .then(response=>{
          if(!response.ok)throw Error("Audio HTTP "+response.status);
          return response.arrayBuffer();
        })
        .then(bytes=>ctx.decodeAudioData(bytes))
        .catch(error=>{this.clips.delete(name);throw error});
      this.clips.set(name,loading);
    }
    return this.clips.get(name);
  }
  async speak(name,onError=()=>{},destination=this.ctx?.destination,onDone=()=>{}){
    this.silence();
    const id=this.seq,ctx=this.ctx;
    try{
      if(!ctx||ctx.state==="closed")throw Error("Audio unavailable");
      const buffer=await this.clip(name);
      if(id!==this.seq)return;
      const source=ctx.createBufferSource();
      source.buffer=buffer;
      source.connect(destination);
      source.onended=()=>{
        source.disconnect();
        if(id!==this.seq)return;
        this.source=null;
        onDone();
      };
      source.start();
      this.source=source;
    }catch(error){
      if(id===this.seq)onError(error.message);
    }
  }
  prepare(){
    if(this.loading)return this.loading;
    const worker=new Worker(url("stt/recognizer.js"));
    this.loading=new Promise((resolve,reject)=>{
      const timeout=setTimeout(fail,120000);
      function fail(){
        clearTimeout(timeout);
        reject(Error("Nutq modeli yuklanmadi"));
      }
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(data.type==="error")fail();
        if(data.type==="ready"){
          clearTimeout(timeout);
          worker.onmessage=worker.onerror=null;
          resolve(worker);
        }
      };
    }).catch(error=>{
      worker.terminate();this.loading=null;throw error;
    });
    return this.loading;
  }
  async listen({signal,partial,ready,finishing,streamFactory,autoFinish=()=>true,level}){
    signal.throwIfAborted();
    this.silence();
    let stream,input,source,worker,closed=false,finished=false,deadline,abort;
    const stopTracks=()=>stream?.getTracks().forEach(t=>t.stop());
    const canceled=new Promise((_,reject)=>{
      abort=()=>{stopTracks();reject(signal.reason)};
      signal.addEventListener("abort",abort,{once:true});
    });
    try{
      const activation=this.activate(),ctx=this.ctx;
      const get=streamFactory||(()=>navigator.mediaDevices.getUserMedia({
        audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}
      }));
      const capture=Promise.resolve(get(ctx)).then(mic=>{
        stream=mic;
        if(closed||signal.aborted)stopTracks();
        else stream.getAudioTracks().forEach(t=>{t.enabled=false});
      });
      this.worklet??=ctx.audioWorklet.addModule(url("stt/microphone.js")).catch(e=>{this.worklet=null;throw e});
      const prepared=await Promise.race([canceled,Promise.all([this.prepare(),capture,activation,this.worklet])]);
      signal.throwIfAborted();
      worker=prepared[0];
      const tracks=stream.getAudioTracks();
      if(!tracks.some(t=>t.readyState==="live"))throw Error("Mikrofon uzildi");
      source=ctx.createMediaStreamSource(stream);
      input=new AudioWorkletNode(ctx,"speech-input",{numberOfOutputs:0});
      const turn=new Promise((resolve,reject)=>{
        let transcript="",settledAt=null,samples=0,lastSound=0,noise=.002;
        const fail=()=>reject(Error("Nutqni aniqlab bo‘lmadi."));
        function finish(){
          if(finished||closed)return;
          finished=true;finishing();
          input.port.postMessage("finish");
          clearTimeout(deadline);
          deadline=setTimeout(fail,15000);
        }
        worker.onerror=fail;
        worker.onmessage=({data})=>{
          if(data.type==="error")return fail();
          if(data.type==="done")return resolve(transcript.trim());
          for(const event of data.events||[]){
            if(event.type==="partial"){
              const words=[...event.open,...event.tail];
              if(words.some(w=>/[\p{L}\p{N}]/u.test(w.text)))settledAt=null;
              partial(append(transcript,words));
              continue;
            }
            if(event.type==="commit"||event.type==="replace"){
              transcript=append(event.type==="replace"?"":transcript,event.words);
              partial(transcript);
              // Wait for Silero's end-of-speech commit. Partial text is preview only.
              if(event.type==="commit"&&event.words.length&&transcript.trim())settledAt=samples;
            }
          }
        };
        input.port.onmessage=({data})=>{
          if(!data){stopTracks();worker.postMessage({type:"stop"});return}
          // Count captured audio, not wall time. A slow 3D frame is not silence.
          samples+=data.length;
          let power=0;
          for(const v of data)power+=v*v;
          const rms=Math.sqrt(power/data.length);
          noise+=(rms-noise)*(rms<noise ? .2 : .005);
          if(rms>Math.max(.007,noise*2.5))lastSound=samples;
          level?.(Math.min(1,Math.sqrt(rms*6)));
          worker.postMessage({type:"audio",samples:data},[data.buffer]);
          // Give the next item time to arrive, including speech still being decoded.
          if(settledAt!==null&&autoFinish()&&samples-settledAt>=2*16000&&samples-lastSound>12800)finish();
        };
        input.onprocessorerror=fail;
        for(const track of tracks)track.onended=()=>{if(!finished)fail()};
        worker.postMessage({type:"start",language:"uz-Latn"});
        source.connect(input);
        tracks.forEach(t=>{t.enabled=true});
        deadline=setTimeout(finish,45000);
        ready(finish);
      });
      return await Promise.race([turn,canceled]);
    }catch(error){
      if(worker){worker.terminate();this.loading=null}
      throw error;
    }finally{
      closed=true;
      clearTimeout(deadline);
      signal.removeEventListener("abort",abort);
      stopTracks();source?.disconnect();input?.disconnect();input?.port.close();
      if(worker)worker.onmessage=worker.onerror=null;
    }
  }
}
