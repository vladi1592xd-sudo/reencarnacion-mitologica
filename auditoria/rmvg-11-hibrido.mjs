// Experimental only. All coordinates refer to original PNG pixels.
export function layoutHybrid({width,height,bounds,footX,footY,headHeight,referenceHead,referenceScale=1}, W,H) {
 const values=[width,height,footX,footY,headHeight,referenceHead,referenceScale,W,H,...bounds];
 if(values.some(v=>!Number.isFinite(v))||Math.min(width,height,headHeight,referenceHead,referenceScale,W,H)<=0) throw Error("Invalid geometry");
 const [l,t,r,b]=bounds;
 if(l<0||t<0||r>width||b>height||l>=r||t>=b||footX<=l||footX>=r||footY<=t||footY>b) throw Error("Invalid anchors");
 const baseline=H*.88, center=W/2, margin=W*.04;
 const desired=referenceHead/headHeight*referenceScale;
 const scale=Math.min(desired,(center-margin)/(footX-l),(W-center-margin)/(r-footX),baseline/(footY-t),(H-baseline)/Math.max(1,b-footY));
 return {scale,width:width*scale,height:height*scale,left:center-footX*scale,top:baseline-footY*scale,baseline,limited:scale<desired};
}
