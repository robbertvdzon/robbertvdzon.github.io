class Recorder extends AudioWorkletProcessor {
  constructor(){
    super()
    this.buffer=new Int16Array(1600)
    this.used=0
    this.active=true
    this.port.onmessage=()=>{
      this.active=false
      if(this.used)this.port.postMessage(this.buffer.slice(0,this.used))
      this.port.postMessage(null)
    }
  }
  process(inputs){
    if(!this.active)return false
    const audio=inputs[0][0]
    if(audio) for(const sample of audio){
      this.buffer[this.used++]=Math.max(-32768,Math.min(32767,Math.round(sample*32768)))
      if(this.used===this.buffer.length){
        this.port.postMessage(this.buffer)
        this.used=0
      }
    }
    return true
  }
}
registerProcessor('recorder',Recorder)
