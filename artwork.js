"use strict";
// 纸盒、货品和停发卷帘均为内嵌矢量。小批量逐件绘制，大批量按品类压缩。
const Art = (() => {
  const id = (name,paths) => `<symbol id="${name}" viewBox="0 0 24 24">${paths}</symbol>`;
  const icon = name => `<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const graphics = {
    undo:'M4 5v6h6M4 11l4-4c5-5 13-2 13 5s-7 10-12 7',
    reset:'M4 4v6h6M4 10a8.6 8.6 0 1 1 2 8',
    clock:'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2',
    box:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5M12 12v10M7 4.5l10 5v4',
    sheet:'M9 4H5v17h14V4h-4M9 2h6v4H9zM9 11h6M9 16h4',
    arrow:'M3 12h17m-6-6 6 6-6 6',
    more:'m9 5 7 7-7 7',
    down:'m5 9 7 7 7-7',
    close:'M5 5l14 14M19 5 5 19',
    compare:'M3 7h17l-4-4M21 17H4l4 4M7 7v4M17 17v-4',
    check:'M4 12l5 5L20 6',
    alert:'M12 3 2 21h20L12 3ZM12 10v4m0 3v.2',
    save:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
    edit:'m4 16 12-12 4 4-12 12H4zm9-9 4 4',
    stock:'M2 21V8l10-5 10 5v13H2zM6 21V11h12v10M6 15h12M6 18h12',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
    plus:'M4 12h16M12 4v16',minus:'M4 12h16'
  };
  function carton(g) {
    const orange = g === 0;
    const [front,dark,top,cap] = orange
      ? ['#ff8b2f','#ca4717','#ffc368','#a13e22']
      : ['#3eb89a','#117562','#92dab3','#0a5f51'];
    const fruit = orange
      ? '<circle cx="20" cy="59" r="12" fill="#ffedaf"/><circle cx="20" cy="59" r="9" fill="#ff9c28"/><path d="M20 50v18m-9-9h18m-15-6 12 12m-12 0 12-12" stroke="#fff7cc" stroke-width="1.4"/>'
      : '<path d="M18 48c7-2 7 5 9 7 9 9 2 17-7 17S3 65 12 55c2-3 1-6 6-7" fill="#d7ed79"/><ellipse cx="16" cy="60" rx="2" ry="4" fill="#f6ffd3" transform="rotate(24 16 60)"/>';
    return `<g id="unit${g}">
      <path d="M0 21 9 6V1h40v6l7 5v69L41 92H0Z" fill="${dark}" stroke="#0f252b" stroke-opacity=".26" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M0 21h41v71H0Z" fill="${front}"/>
      <path d="M0 21 9 6h40l-8 15Z" fill="${top}"/>
      <path d="m41 0 8 1v5l-8 15 15-9-7-6" fill="${dark}"/>
      <path d="M9 1h40v5H9z" fill="${front}"/>
      <path d="M9 5h40M1 21h40v70" stroke="#fff9da" opacity=".6" fill="none" stroke-width="1.5"/>
      <path d="M4 27h33v10H4Z" fill="#fff8da"/>
      <path d="M8 29v6m2-6v6m4-6v6m5-6v6m4-6v6m2-6v6m5-6v6m2-6v6" stroke="${cap}" stroke-width="1.8"/>
      <path d="M2 24v58" stroke="#fffbdb" stroke-width="1.5" opacity=".4"/>
      <ellipse cx="24" cy="14" rx="8.4" ry="3.6" fill="${cap}"/>
      <rect x="16" y="10" width="16" height="4" fill="#e8ddbf"/>
      <ellipse cx="24" cy="10" rx="8" ry="3.5" fill="#fffeee"/>
      ${fruit}<path d="M20 48q-3-8-10-6 2 6 10 6m0 0q0-6 8-7-1 6-8 7" fill="#195746"/>
      <path d="m45 31 8-5m-8 9 8-5m-8 30 8-5m-8 9 8-5M8 79h24" stroke="#fcf9d8" stroke-width="2" opacity=".8"/>
    </g>`;
  }
  const gradient = (name,c1,c2) => `<linearGradient id="${name}" x2="0" y2="1"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  const defs = `<svg aria-hidden="true" width="0" height="0" class="defs"><defs>
    ${Object.entries(graphics).map(([name,d])=>id("i-"+name,'<path d="'+d+'"/>')).join("")}
    ${carton(0)}${carton(1)}
    ${gradient("kraft","#f6ca84","#dfa158")}${gradient("edge","#edac60","#bf793f")}
    ${gradient("inside","#905533","#583626")}${gradient("metal","#799197","#405960")}
    <pattern id="slats" width="10" height="12" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="#c9d3d0"/><path d="M0 1h10" stroke="#edf3f1" stroke-width="2"/><path d="M0 11h10" stroke="#94a8a9"/></pattern>
    <pattern id="stripe" width="26" height="18" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)"><rect width="26" height="18" fill="#28414c"/><rect width="13" height="18" fill="#f6b543"/></pattern>
    <pattern id="bars" width="27" height="16" patternUnits="userSpaceOnUse"><path d="M1 0v16m3-16v16m4-16v16m7-16v16m6-16v16m3-16v16" stroke="#283035" stroke-width="1.5"/><path d="M11 0v16m7-16v16" stroke="#283035" stroke-width="3"/></pattern>
    <filter id="floorShadow" x="-25%" width="150%" y="-100%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs></svg>`;
  const unit = g => `<svg viewBox="-2 -2 60 97" class="product" aria-hidden="true"><use href="#unit${g}"/></svg>`;
  const marks = '<path d="M36 47V32h16M388 32h16v15M36 196v15h16m336 0h16v-15" fill="none" stroke="#91a6aa" stroke-width="1.5"/>';
  function scene(content) {
    return `<svg viewBox="0 0 440 252" class="scene" aria-hidden="true">${marks}${content}</svg>`;
  }
  function closed(cut) {
    return scene(`<path d="M70 212h296l28 15H40z" fill="#cfd8d8"/>
      <path d="M95 206V45h250v161" stroke="#a4b6b7" stroke-width="13" fill="#50666c"/>
      <rect x="108" y="58" width="224" height="145" fill="url(#slats)"/>
      <rect x="86" y="27" width="268" height="32" rx="3" fill="url(#metal)"/>
      <path d="M100 45h74m91 0h73" stroke="#cbd6d0" stroke-width="3" stroke-dasharray="3 4"/>
      <rect x="149" y="100" width="142" height="49" rx="4" fill="#fff3e5" stroke="#db632e" stroke-width="2"/>
      <text x="220" y="130" text-anchor="middle" font-size="18" font-weight="700" fill="#aa3a1c">${cut} 停发</text>
      <path d="M85 197h270v15H85Z" fill="url(#stripe)"/>
      <path d="M64 209v-54m312 54v-54" stroke="#37505d" stroke-width="11"/>
      <path d="M64 209v-54m312 54v-54" stroke="#f8b641" stroke-width="11" stroke-dasharray="10 9"/>`);
  }
  function pack(row,num,loose=false) {
    const total = row[0]+row[1];
    if (!total) return scene('<path d="M118 115h237l-40 50H78Z" stroke-dasharray="7 6" stroke="#93a6a9" stroke-width="2" fill="#dbe3e3"/><text x="219" y="146" text-anchor="middle" font-size="17" fill="#51666d">未装箱</text>');
    const batch = total>12;
    const products = row.flatMap((n,g)=>Array(batch ? Number(n>0) : n).fill(g));
    const count = products.length, cols = Math.max(3,Math.ceil(count/(count>5 ? 2 : 1)));
    const width = cols*51+24, x = 201-width/2, y = 158;
    const lines = count>5 ? 2 : 1;
    const depth = lines===2 ? 63 : 36;
    const offset = lines===2 ? 37 : 23;
    const floor = `<path d="M${x-4} 227h${width+7}l${offset+35} -${depth}h-${width+18}Z" fill="#263827" opacity=".23" filter="url(#floorShadow)"/>`;
    const wall = loose ? "" : `<g stroke-linejoin="round" stroke="#945124" stroke-width="1.2">
      <path d="M0 0l${offset} -${depth}h${width}L${width} 0Z" fill="url(#inside)"/>
      <path d="M${offset} -${depth}l-23 -35h${width}l23 35Z" fill="#dfa75e"/>
      <path d="M0 0l-54 -21 ${offset} -${depth} 54 21Z" fill="#f7cf8d"/>
      <path d="M${width} 0v66l${offset} -${depth}v-66Z" fill="url(#edge)"/>
      <path d="M${width} 0l${offset} -${depth} 48 10 -${offset} ${depth}Z" fill="#f6c782"/>
      <path d="M-52 -21l${offset} -${depth}m${width+54} 22 45 9" stroke="#fff0c5" stroke-width="2"/>
      </g>`;
    const units = products.map((g,i)=>{
      const rear = lines===2 && i<cols, inRow=rear ? cols : count-(lines-1)*cols;
      const stride=batch?76:51;
      const tx=(width-inRow*stride)/2+(stride-41)/2+(i%cols)*stride+(rear?20:0);
      const ty=(rear?-132:-89)+(loose ? 14 : 0);
      const tag = batch ? `<rect x="-10" y="-29" width="62" height="24" rx="5" fill="#142e38"/><text x="21" y="-12" fill="white" font-size="14" font-weight="700" text-anchor="middle">${row[g]>999?"整批":"×"+row[g]}</text>` : "";
      return `<g transform="translate(${tx} ${ty})"><use href="#unit${g}"/>${tag}</g>`;
    }).join("");
    const front = loose ? `<rect x="-10" y="12" width="${width+35}" height="24" fill="url(#metal)" rx="3"/><rect x="14" y="33" width="${width-15}" height="12" fill="#334e58"/>`
    : `<path d="M0 0h${width}v66H0z" fill="url(#kraft)" stroke="#b1783f" stroke-width="1.3"/>
      <path d="M2 2h${width-4}" stroke="#fff0c3" stroke-width="3"/>
      <path d="M${width/2-13} 1h26v28l-6-3-5 3-5-3-6 2-4-2Z" fill="#fce7b5" opacity=".76"/>
      <g transform="translate(13 11)"><rect width="56" height="45" rx="2" fill="#fff9e9"/>
      <text x="5" y="20" font-size="20" font-weight="800" fill="#1a3943">${String(num).padStart(2,"0")}</text>
      <path d="M34 8h16M34 12h10" stroke="#597270" stroke-width="2"/><rect x="5" y="25" width="46" height="14" fill="url(#bars)"/></g>
      <path d="M${width-46} 49h30m-23-5V23l-6 7m6-7 6 7m9 14V23l-6 7m6-7 6 7" stroke="#72431f" stroke-width="2.7" fill="none"/>
      <path d="M4 63h${width-8}" stroke="#cf8844"/>`;
    const scale=cols===6 ? "translate(24 22) scale(.89)" : "";
    return scene(`<g transform="${scale}">${floor}<g transform="translate(${x} ${y})">${wall}${units}${front}</g></g>`);
  }
  return {icon,defs,unit,closed,pack};
})();
