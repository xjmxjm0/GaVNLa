// Positions are measured from the canvas center, in CSS pixels.
export function zoom(view,next,x=0,y=0){
 const scale=Math.max(.7,Math.min(50,next)),k=scale/view.scale;
 return {x:x+(view.x-x)*k,y:y+(view.y-y)*k,scale};
}
const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function mapGesture(){
 const fingers=new Map();
 let tap=null;
 return {
  down(id,p,hit){
   fingers.set(id,p);
   tap=fingers.size===1?hit:null;
  },
  pressed(id){return fingers.has(id)},
  move(id,p){
   const old=fingers.get(id);
   if(!old||tap!==null&&distance(p,old)<6)return null;
   tap=null;
   fingers.set(id,p);
   if(fingers.size===1)return v=>({...v,x:v.x+p.x-old.x,y:v.y+p.y-old.y});
   if(fingers.size!==2)return null;
   // Pointer events move one finger at a time. Anchor the map at the
   // previous midpoint and then move that midpoint along with both fingers.
   const other=[...fingers].find(([key])=>key!==id)[1];
   const from=midpoint(old,other),to=midpoint(p,other);
   const ratio=Math.max(5,distance(p,other))/Math.max(5,distance(old,other));
   return v=>{
    const next=zoom(v,v.scale*ratio,from.x,from.y);
    return {...next,x:next.x+to.x-from.x,y:next.y+to.y-from.y};
   };
  },
  up(id,cancel=false){
   if(!fingers.delete(id))return null;
   const hit=cancel?null:tap;
   tap=null;
   return hit;
  }
 };
}
