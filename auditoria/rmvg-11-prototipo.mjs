export const calibration = [
  {
    "id": "HUM-094",
    "vista": "frontal",
    "w": 800,
    "h": 427,
    "head": 10,
    "feet": 420,
    "driveId": "1okpwuNIFr5L8Afkh-PXbbm7ctXclPNfy",
    "sha": "bd672cbba8523b82b63620b4256b3d2e70b33220ae6fb4fd429d796dfc36d1d6",
    "bounds": [
      191,
      6,
      572,
      421
    ]
  },
  {
    "id": "HUM-094",
    "vista": "espalda",
    "w": 566,
    "h": 692,
    "head": 27,
    "feet": 679,
    "driveId": "1K5U_tlhPQhHLIpXCjE8kQ_CAkd5c8p29",
    "sha": "ad708f047f871a82da64c9ae61ce7f9fe0ef8c0d5c13829afa147735df34c4e6",
    "bounds": [
      12,
      12,
      554,
      680
    ]
  },
  {
    "id": "AMA-004",
    "vista": "frontal",
    "w": 512,
    "h": 512,
    "head": 17,
    "feet": 495,
    "driveId": "1lGJYeXRpKMk4lIGcKJwiZKQYJEQ_1hNk",
    "sha": "555df804bdcf11357d457c463277cc57cc0745ad309801d18d5775e9a6a69804",
    "bounds": [
      85,
      16,
      427,
      496
    ]
  },
  {
    "id": "AMA-004",
    "vista": "espalda",
    "w": 512,
    "h": 512,
    "head": 17,
    "feet": 495,
    "driveId": "1Qt19QKkvoL18WDKJtfzTWUld1-blf6es",
    "sha": "7296c2bf6f98b00bd581e2109552cb3e3654d273d47f8e5208313b765c755a08",
    "bounds": [
      80,
      16,
      431,
      496
    ]
  }
];
export function layout(items,width,height,targetRatio=.72){
 if(!items.length||width<=0||height<=0)throw Error('invalid layout');
 for(const p of items){const [l,t,r,b]=p.bounds;if(!(0<=l&&l<r&&r<=p.w&&0<=t&&t<b&&b<=p.h&&t<=p.head&&p.head<p.feet&&p.feet<=b))throw Error('invalid anchors');}
 const above=Math.max(...items.map(p=>(p.feet-p.bounds[1])/(p.feet-p.head)));
 const below=Math.max(...items.map(p=>(p.bounds[3]-p.feet)/(p.feet-p.head)));
 const fitted=Math.min(height*targetRatio,height/(above+below),...items.map(p=>width*(p.feet-p.head)/(p.bounds[2]-p.bounds[0])));
 const baseline=height-below*fitted;
 return items.map(p=>{const scale=fitted/(p.feet-p.head),[l,t,r,b]=p.bounds;const left=(width-(r-l)*scale)/2-l*scale,top=baseline-p.feet*scale;return {...p,scale,width:p.w*scale,height:p.h*scale,left,top,baseline,bodyHeight:fitted,visible:{left:left+l*scale,top:top+t*scale,right:left+r*scale,bottom:top+b*scale}}});
}
export function render(img,p){Object.assign(img.parentElement.style,{overflow:'hidden'});Object.assign(img.style,{position:'absolute',width:p.width+'px',height:p.height+'px',left:p.left+'px',top:p.top+'px',maxWidth:'none',maxHeight:'none',objectFit:'fill'});}
