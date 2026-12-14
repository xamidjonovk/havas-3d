// Uses the store's aisle grid, collision checks, shelf inventory and trolley.
import {label} from "./order.mjs";
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));

export class Shopper {
  constructor(app,notify,done){
    this.app=app;
    this.notify=notify;
    this.done=done;
    this.active=false;
  }
  start(rows){
    const a=this.app;
    if(!a.walking||this.active||!rows.length)return;
    this.rows=rows.map(r=>({...r,picked:0}));
    this.issues=[];
    this.active=true;
    this.paused=false;
    a._input.release();a._input.free();
    if(!a.trolley.held)a.trolley.place(a.player);
    this.original=a.player.update;
    a.player.update=(dt,x,y,fast)=>{
      if(!this.active||!a.walking||this.paused||document.hidden){
        if(this.collecting!=null)a._arrivedAt=0;
        return this.original.call(a.player,dt,0,0,false);
      }
      try{this.step(dt)}
      catch(err){console.error(err);this.stop("Harakat uzildi. Qolgan ro‘yxatni tekshiring.")}
    };
    try{this.next()}catch(err){console.error(err);this.stop("Yo‘l topilmadi.")}
  }
  stop(reason,arrived=false){
    if(!this.active)return;
    this.active=false;
    const a=this.app;
    a.player.update=this.original;
    a.player.vx=a.player.vz=0;
    a.stopGuide();
    this.done(reason,arrived,this.rows,this.issues);
  }
  next(){
    const a=this.app,guide=a.guideTo;
    this.collecting=null;
    a.stopGuide();
    const remaining=this.rows.filter(r=>!r.failed&&r.picked<r.count);
    const near=row=>guide.spots({product:row.p.id}).reduce((d,s)=>Math.min(d,distance(s,a.player)),Infinity);
    const choices=remaining.map(row=>({row,d:near(row)})).sort((a,b)=>a.d-b.d);
    this.row=null;
    for(const {row} of choices){
      if(a.guide({product:row.p.id})){this.row=row;break}
      this.miss(row,"Yo‘l topilmadi");
    }
    if(!this.row){
      if(!this.rows.some(r=>r.picked))return this.stop("Mahsulotlar olinmadi");
      if(!a.guide({action:"checkout"}))return this.stop("Kassaga yo‘l topilmadi");
    }
    this.path=guide.path.slice();
    this.target=guide.target;
    this.destination=this.path.at(-1);
    this.elapsed=0;
    this.wait=0;
    this.retries=0;
    this.best=Infinity;
    this.timeLimit=guide.distance*3+18;
    this.notify(this);
  }
  miss(row,why){
    row.failed=true;
    this.issues.push(label(row.p)+" — "+why);
  }
  blocked(){
    if(!this.row)return this.stop("Kassaga yo‘l yopiq");
    this.miss(this.row,"yo‘l yopiq");this.next();
  }
  detour(){
    if(++this.retries>3)return this.blocked();
    // Penalise occupied cells in a private copy. Do not modify store collisions.
    const {grid,player,people}=this.app,avoid=Object.create(grid);
    avoid.clear=grid.clear.slice();
    for(const {root} of people?.list||[]){
      if(distance(root,player)>5)continue;
      const ix=grid.index(root.x,root.z);
      if(ix<0)continue;
      const x=ix%grid.w,z=Math.floor(ix/grid.w),r=Math.ceil(.72/grid.cell);
      for(let j=Math.max(0,z-r);j<=Math.min(grid.h-1,z+r);j++)
        for(let i=Math.max(0,x-r);i<=Math.min(grid.w-1,x+r);i++)
          if(Math.hypot(i-x,j-z)*grid.cell<.68)avoid.clear[j*grid.w+i]=0;
    }
    this.path=avoid.path(player,this.destination,.315)||grid.path(player,this.destination,.305)||this.path;
    this.best=Infinity;this.wait=0;
  }
  step(dt){
    const a=this.app,p=a.player,g=a.guideTo;
    if(g.target!==this.target||!a.trolley.held)return this.stop("Yig‘ish to‘xtatildi");
    this.elapsed+=dt;
    if(this.elapsed>this.timeLimit)return this.blocked();
    if(this.collecting!=null){
      this.original.call(p,dt,0,0,false);
      this.collecting-=dt;
      if(this.collecting>0)return;
      this.collecting=null;
      if(!this.row){
        a._setNear();
        if(a.near?.kind!=="checkout"&&distance(p,g.goal)>.85)return this.blocked();
        return this.stop("Kassaga yetib keldik",true);
      }
      if(this.row.picked>=this.row.count)return this.next();
      return this.take();
    }
    const goal=this.destination;
    const remaining=distance(p,goal);
    if(remaining<.26 || (this.wait>1 && remaining<.68)){
      this.original.call(p,dt,0,0,false);
      g.arrived=true;
      a._showGuide();
      a._goal=a._found();
      a._turning=true;
      a._arrivedAt=0;
      if(a._goal.size)a.pointer.set(a._goal);
      this.collecting=.78;
      return;
    }
    while(this.path.length>1&&distance(p,this.path[0])<.22){
      this.path.shift();this.best=Infinity;this.wait=0;
    }
    const point=this.path[0],d=distance(p,point);
    if(d<this.best-.035){this.best=d;this.wait=0}else this.wait+=dt;
    if(this.wait>1.35)return this.detour();
    const yaw=Math.atan2(p.x-point.x,p.z-point.z);
    a._turning=false;
    p.yaw=smooth(p.yaw,p.yaw+wrap(yaw-p.yaw),dt*9);
    p.pitch=smooth(p.pitch,-.14,dt*5);
    const delta=wrap(yaw-p.yaw);
    const speed=Math.min(.76,d*1.55)*Math.max(.1,Math.cos(delta));
    this.original.call(p,dt,-Math.sin(delta)*speed,Math.cos(delta)*speed,true);
  }
  take(){
    const a=this.app,row=this.row,p=row.p,at=a.player;
    const here={x:at.x,z:at.z,y:1.2};
    const ids=a.stock.nearest(p.index,here,30,2.8);
    const goal=a._goal||a.guideTo.goal;
    const choices=ids.map(id=>({id,pose:a.stock.pose(id)}));
    for(const bulk of a.world.stage.bulk){
      if(bulk.product===p.index&&distance(at,bulk)<2.8)choices.push({id:-1,bulk,pose:bulk});
    }
    choices.sort((x,y)=>distance(goal,x.pose)-distance(goal,y.pose));
    const hit=choices[0];
    if(!hit){this.miss(row,"javonda topilmadi");return this.next()}
    const before=a.cart.count(p.id);
    a._take({product:p,id:hit.id,bulk:hit.bulk});
    if(a.cart.count(p.id)<=before){this.miss(row,"savat limiti");return this.next()}
    row.picked++;
    a._arrivedAt=0;
    this.collecting=row.picked===row.count?.85:.36;
    this.notify(this);
  }
}
