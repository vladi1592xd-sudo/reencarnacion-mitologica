export const calibration = [
  {
    "id": "HUM-094",
    "vista": "frontal",
    "w": 800,
    "h": 427,
    "head": 10,
    "feet": 420,
    "driveId": "1okpwuNIFr5L8Afkh-PXbbm7ctXclPNfy",
    "sha": "bd672cbba8523b82b63620b4256b3d2e70b33220ae6fb4fd429d796dfc36d1d6"
  },
  {
    "id": "HUM-094",
    "vista": "espalda",
    "w": 566,
    "h": 692,
    "head": 27,
    "feet": 679,
    "driveId": "1K5U_tlhPQhHLIpXCjE8kQ_CAkd5c8p29",
    "sha": "ad708f047f871a82da64c9ae61ce7f9fe0ef8c0d5c13829afa147735df34c4e6"
  },
  {
    "id": "AMA-004",
    "vista": "frontal",
    "w": 512,
    "h": 512,
    "head": 17,
    "feet": 495,
    "driveId": "1lGJYeXRpKMk4lIGcKJwiZKQYJEQ_1hNk",
    "sha": "555df804bdcf11357d457c463277cc57cc0745ad309801d18d5775e9a6a69804"
  },
  {
    "id": "AMA-004",
    "vista": "espalda",
    "w": 512,
    "h": 512,
    "head": 17,
    "feet": 495,
    "driveId": "1Qt19QKkvoL18WDKJtfzTWUld1-blf6es",
    "sha": "7296c2bf6f98b00bd581e2109552cb3e3654d273d47f8e5208313b765c755a08"
  }
];
export function layout(items,width,height,targetRatio=.72){
 if(!items.length||width<=0||height<=0)throw Error('invalid layout');
 const target=Math.min(height*targetRatio,...items.map(p=>width*(p.feet-p.head)/p.w),height/Math.max(...items.map(p=>p.feet/(p.feet-p.head))) );
 const above=Math.max(...items.map(p=>p.feet*target/(p.feet-p.head)));
 const below=Math.max(...items.map(p=>(p.h-p.feet)*target/(p.feet-p.head)));
 const fitted=target*Math.min(1,height/(above+below));
 const baseline=height-Math.max(...items.map(p=>(p.h-p.feet)*fitted/(p.feet-p.head)));
 return items.map(p=>{const scale=fitted/(p.feet-p.head);return {...p,scale,width:p.w*scale,height:p.h*scale,left:(width-p.w*scale)/2,top:baseline-p.feet*scale,baseline,bodyHeight:fitted}});
}
export function render(img,p){Object.assign(img.style,{position:'absolute',width:p.width+'px',height:p.height+'px',left:p.left+'px',top:p.top+'px',maxWidth:'none',maxHeight:'none',objectFit:'fill'});}
