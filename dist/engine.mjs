export const DEFAULTS = Object.freeze({ smile:0.28, laugh:0.68, jaw:0.16, hold:220, smoothing:100, cooldown:1400 });
export const LABELS = Object.freeze({ neutral:'平静', smile:'微笑', laugh:'大笑', unknown:'无法判断' });

export function normalizeConfig(input = {}) {
  const cfg = {...DEFAULTS};
  const ranges = {smile:[0.01,0.7],laugh:[0.3,0.9],jaw:[0.02,0.6],hold:[80,600],smoothing:[0,300],cooldown:[500,3000]};
  for (const [key,[min,max]] of Object.entries(ranges)) {
    const n = Number(input[key]);
    if (Number.isFinite(n)) cfg[key] = Math.min(max,Math.max(min,n));
  }
  cfg.laugh = Math.max(cfg.laugh,cfg.smile+0.1);
  return cfg;
}

export class ExpressionEngine {
  constructor(config = DEFAULTS) { this.config=normalizeConfig(config); this.reset(); }
  reset() {
    this.state='unknown'; this.candidate=null; this.candidateSince=0; this.lastTime=null;
    this.signals={smile:0,jaw:0}; this.armed=true; this.lastBurst=-Infinity;
    this.releaseSince=null; this.faceValid=false;
  }
  configure(config) { this.config=normalizeConfig(config); this.reset(); }
  update(raw, now) {
    const dt = this.lastTime == null ? 50 : Math.min(120,Math.max(0,now-this.lastTime));
    const gap = this.lastTime != null && now-this.lastTime > 350;
    this.lastTime=now;
    const valid=Boolean(raw && Number.isFinite(raw.smile) && Number.isFinite(raw.jaw));
    if (!valid) {
      this.state='unknown'; this.candidate=null; this.faceValid=false; this.releaseSince=null;
      return {state:this.state,signals:null,burst:false,armed:this.armed,candidate:null};
    }
    if (gap) {this.state='unknown'; this.candidate=null; this.faceValid=false; this.releaseSince=null;}
    const alpha=this.faceValid ? (this.config.smoothing===0 ? 1 : 1-Math.exp(-dt/this.config.smoothing)) : 1;
    for(const k of ['smile','jaw']) this.signals[k]+=alpha*(Math.max(0,Math.min(1,raw[k]))-this.signals[k]);
    this.faceValid=true;
    const {smile:s,jaw:j}=this.signals, c=this.config;
    const strongThreshold=this.state==='laugh'?c.laugh-0.10:c.laugh;
    const jawThreshold=this.state==='laugh'?Math.max(0,c.jaw-0.05):c.jaw;
    const closedThreshold=Math.min(0.98,c.laugh+0.14)-(this.state==='laugh'?0.08:0);
    const strong=s>=strongThreshold && (j>=jawThreshold || s>=closedThreshold);
    // Keep a positive release threshold even with very sensitive smile settings.
    // A fixed -0.10 would make smile impossible to exit when entry <= 0.10.
    const smileExit=Math.max(c.smile*.6,c.smile-.10);
    const mild=s>=(this.state==='smile'||this.state==='laugh'?smileExit:c.smile);
    const next=strong?'laugh':mild?'smile':'neutral';
    // Rearm only after a continuous release below the *entry* criterion.
    const entryStrong=s>=c.laugh && (j>=c.jaw || s>=Math.min(0.98,c.laugh+0.14));
    if(!entryStrong) {
      if(this.releaseSince===null) this.releaseSince=now;
      if(now-this.releaseSince>=300 && now-this.lastBurst>=c.cooldown) this.armed=true;
    } else this.releaseSince=null;
    let changed=false,burst=false;
    if(next!==this.state) {
      if(this.candidate!==next) {this.candidate=next;this.candidateSince=now;}
      if(now-this.candidateSince>=c.hold) {this.state=next;this.candidate=null;changed=true;}
    } else this.candidate=null;
    if(changed && this.state==='laugh' && this.armed && now-this.lastBurst>=c.cooldown) {
      burst=true;this.armed=false;this.lastBurst=now;
    }
    return {state:this.state,signals:{...this.signals},burst,armed:this.armed,candidate:this.candidate};
  }
}

export function summarizeTrial(samples, expected) {
  const counts={neutral:0,smile:0,laugh:0,unknown:0};
  for(const row of samples) counts[row.state in counts?row.state:'unknown']++;
  const total=samples.length;
  const ordered=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const majority=!total||ordered[0][1]===ordered[1][1]?'unknown':ordered[0][0];
  return {total,counts,majority,agreement:total?counts[expected]/total:0,validFraction:total?1-counts.unknown/total:0};
}
