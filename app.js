"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const html = (id, markup) => { $(id).innerHTML = markup; };
  const text = (id, content) => { $(id).textContent = content; };
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const {icon,unit} = Art;
  const fmt = n => n.toLocaleString("zh-CN");
  const sum = row => row[0]+row[1];
  const pad = value => String(value).padStart(2,"0");
  const btn = (key, label, style="", value="", off=false) =>
    `<button data-action="${key}" data-value="${value}" class="${style}" ${off?"disabled":""}>${label}</button>`;
  const tag = (g, title) => `<span class="sku g${g}">${title}</span>`;
  let base;
  try { base = Dispatch.fromData(window.TASK_INPUT); }
  catch (error) {
    $("fatal").hidden=false;
    text("fatal","请检查 data.js。"+error.message);
    $("reset").disabled=true;
    return;
  }
  const demo = window.TASK_INPUT.example || {};
  const names = base.names.map(esc), goods = base.goods.map(esc);
  const products = goods.map((g,i)=>esc(demo.products?.[i] || base.goods[i]));
  const destination = demo.destination || "门店补货";
  const ref = String(demo.reference || "XS-0427");
  const rowText = row => row.map((n,g)=>n ? products[g]+" "+fmt(n)+" 盒" : "").filter(Boolean).join("、");
  const entries = [];
  const empty = () => ({input:structuredClone(base),selected:null,checked:[],updated:""});
  let state = empty(), trial = null, result, view, picked, error="", timer;
  let cursor=0n, page=0n;
  const limit = 15n;
  function numeric(id,label,initial,adjust=false) {
    const control = (dir,what) => `<button data-action="adjust" data-target="${id}" data-value="${dir}" aria-label="${label+what}">${icon(dir<0?"minus":"plus")}</button>`;
    return `<span class="number">${adjust?control(-1,"减一"):""}<input aria-label="${label}" type="number" id="${id}" min="0" step="1" max="${Dispatch.LIMIT}" value="${initial}">${adjust?control(1,"加一"):""}</span>`;
  }
  function build() {
    html("sprites",Art.defs);
    text("ref","订单 "+ref);
    text("customer",destination);
    html("undo",icon("undo")+"撤销");
    html("reset",icon("reset")+"重置");
    html("close",icon("close"));
    html("demand",goods.map((g,i)=>`
      <div class="item">
        ${unit(i)}
        <div class="item-name"><small>${g}</small><b>${products[i]}</b></div>
        ${numeric("order-"+i,g+"需求",base.order[i],true)}
        <span id="demand-${i}" class="availability"></span>
      </div>`).join(""));
    html("bench",names.map((name,w)=>`
      <section class="station" id="station-${w}" aria-label="${name}">
        <div class="station-head">
          <div><h3>${name}</h3><span id="status-${w}"></span></div>
          <button class="cut" data-action="cut" data-value="${w}" title="跳到${name}截单时刻">
            ${icon("clock")}${base.cuts[w]} 截单${icon("more")}
          </button>
        </div>
        <div id="art-${w}" class="art"></div>
        <div class="caption" id="caption-${w}"></div>
        <div class="stock">
          <div class="stockline hdr"><span>货品</span><span>库存 ${icon("edit")}</span><span>可发</span><span>分配</span><span>余量</span></div>
          ${goods.map((g,i)=>`
            <div class="stockline">
              <span>${tag(i,g)}</span>${numeric('stock-'+w+'-'+i,name+g+"库存",base.stock[w][i])}
              <span id="can-${w}-${i}"></span><b id="used-${w}-${i}"></b><span id="left-${w}-${i}"></span>
            </div>`).join("")}
          <div class="fee"><label for="fee-${w}">每包运费</label><span>¥ ${numeric("fee-"+w,name+"每包运费",base.fees[w])}</span></div>
        </div>
      </section>`).join(""));
    $("desk").hidden=false;
  }
  function clock() {
    const now=Dispatch.minutes(view.time);
    const remaining=view.cuts.map(c=>Dispatch.minutes(c)-now);
    const next = Math.min(...remaining.filter(n=>n>0));
    const wi=remaining.indexOf(next);
    $("prev").disabled = error!=="" || now===0;
    $("next").disabled = error!=="" || now===1439;
    html("clockNote",error ? "待修正" : wi<0 ? "今日已停发" :
      names[wi]+"还剩 "+(next>=60 ? Math.floor(next/60)+" 小时 " : "")+(next%60 ? next%60+" 分钟" : ""));
    $("clockNote").classList.toggle("urgent",next<=10 || wi<0);
  }
  function drawStations() {
    const active = result?.active || [false,false];
    goods.forEach((_,g)=>{
      const missing = result?.shortage[g] || 0;
      const elem=$("demand-"+g);
      elem.classList.toggle("short",!!missing);
      elem.textContent=error ? "待修正" : missing ? "缺 "+fmt(missing)+" 盒" : !view.order[g] ? "无需配货" : state.selected!==null ? "已分配" : "可配齐";
    });
    names.forEach((name,w)=>{
      const open=active[w];
      const seq=picked?.ids.indexOf(w) ?? -1;
      const row=picked?.allocation[w] || [0,0];
      const station=$("station-"+w);
      station.classList.toggle("closed",!open && !error);
      station.classList.toggle("waiting",!!result && !picked && open);
      const status=error ? "—" : !open ? "已截单" : seq>=0 ? "可发" : picked ? "未采用" : "待补齐";
      text("status-"+w,status);
      const loose = !picked && open;
      const supply=open ? result.available[w] : [0,0];
      const desc=error ? "请修正输入" : !open ? "当日停发" : seq>=0 ?
        "包裹 "+pad(seq+1)+" · "+fmt(sum(row))+" 盒" : loose ? "本仓可发 "+fmt(sum(supply))+" 盒" : "本单不出包";
      const art= error ? Art.pack([0,0],0) : !open ? Art.closed(view.cuts[w]) :
        loose ? Art.pack(supply,0,true) : Art.pack(row,seq+1);
      const grouped=sum(loose?supply:row)>12;
      html("art-"+w,art+(grouped ? '<small class="grouped">按品类示意</small>' : ""));
      html("caption-"+w,`<b>${desc}</b><span>${error ? "" : !open ? "可发量归零" : loose ?
        "尚未装箱" : rowText(row)}</span>`);
      goods.forEach((_,g)=>{
        const k=w+"-"+g;
        text("can-"+k,error ? "—" : fmt(result.available[w][g]));
        text("used-"+k,picked ? fmt(row[g]) : "—");
        text("left-"+k,error ? "—" : fmt(result.available[w][g]-row[g]));
      });
    });
  }
  function reason(c) {
    if (c.closed?.length) return c.closed.map(w=>names[w]).join("、")+"已截单";
    if (c.missing) return sum(c.missing) ? "缺"+rowText(c.missing) : "会有空包";
    return c.ids.length+" 包 · ¥"+fmt(c.fee);
  }
  function explain() {
    if (picked.ids.length===2) {
      return [0,1].map(w=>{
        const one=result.candidates.find(c=>c.ids.length===1 && c.ids[0]===w);
        return names[w]+"单发"+reason(one);
      }).join("，")+"。";
    }
    const w=picked.ids[0], partner=1-w;
    const other=result.candidates.find(c=>c.ids.length===1 && c.ids[0]===partner);
    if (!other.count) return (other.closed.length ? reason(other) : names[partner]+"单发"+reason(other))+"，"+names[w]+"可单独发齐。";
    if (other.fee===picked.fee) return "两仓单发同价，按仓序推荐"+names[base.first]+"。";
    return "两仓都能单发，"+names[w]+"可省 "+fmt(other.fee-picked.fee)+" 元。";
  }
  function packing(plan,interactive=false) {
    return plan.ids.map((w,i)=>`<div class="packing">
      <div class="pack-title"><b>${pad(i+1)}</b><strong>${names[w]}</strong><span>${fmt(sum(plan.allocation[w]))} 盒</span><b>¥${fmt(view.fees[w])}</b></div>
      <div class="lines">${plan.allocation[w].map((n,g)=>{
        if(!n) return "";
        const key=w+"-"+g, check=interactive ? `<input type="checkbox" data-line="${key}" ${state.checked.includes(key)?"checked":""}>` : "";
        return `<label>${check}${tag(g,products[g])}<strong>× ${fmt(n)}</strong></label>`;
      }).join("")}</div></div>`).join("");
  }
  function forecast() {
    const time=picked.ids.map(w=>view.cuts[w]).sort()[0];
    if(!time || Dispatch.minutes(time)-Dispatch.minutes(view.time)>30) return "";
    const after=Dispatch.solve({...view,time});
    const leaving=names.filter((_,w)=>view.cuts[w]===time);
    const change=!after.winner ? "将缺"+rowText(after.shortage) :
      "需改由"+names[after.winner.ids[0]]+"发货，运费 "+fmt(after.winner.fee)+" 元";
    return '<div class="forecast">'+icon("clock")+"<span>"+time+" "+leaving.join("、")+"停发，"+change+"。</span></div>";
  }
  function why() {
    return `<div class="routes"><h4>仓库比选 <small>先发齐，再比包数和运费</small></h4>${result.candidates.map(c=>{
      const title=c.ids.length===2 ? "双仓合发" : "仅"+names[c.ids[0]];
      const expand=c.count ? c.ids.map(w=>names[w]+"　"+rowText(c.allocation(0n)[w])+"　¥"+fmt(view.fees[w])).join("<br>") :
        c.ids.map(w=>names[w]+"　"+(result.active[w] ? "可发 "+(rowText(result.available[w])||"0 盒") : view.cuts[w]+" 起停发")).join("<br>");
      let verdict="";
      if(c.count && c!==result.winner) {
        verdict=c.ids.length>result.winner.ids.length ? "比推荐多 1 包" :
          c.fee>result.winner.fee ? "比推荐多 "+fmt(c.fee-result.winner.fee)+" 元" : "同价，按仓序排在后面";
      }
      return `<details><summary>${title}<span>${reason(c)}</span>${icon("down")}</summary><p>${expand}${verdict?"<br>"+verdict:""}</p></details>`;
    }).join("")}</div>`;
  }
  function render() {
    view=trial?.input || state.input;
    result=error ? null : Dispatch.solve(view);
    picked=result?.at(state.selected ?? 0n);
    clock();
    drawStations();
    drawSlip();
  }
  function drawSlip() {
    const selected = state.selected!==null && !trial;
    const total=sum(view.order);
    const label=error ? "输入待修正" : trial ? "补货试算" : selected ? "本地交接单" :
      !picked ? "无法发齐" : !total ? "空订单" : "系统建议";
    const status=error ? "暂停计算" : selected ? "已选用" : trial ? "尚未采用" : !picked ? "暂停装箱" : "未选用";
    $("slip").className=error || !picked ? "blocked" : trial ? "trying" : selected ? "confirmed" : "";
    const brief=error ? "请修正输入" : picked ? picked.ids.length+" 包 · "+fmt(picked.fee)+" 元" : "缺"+rowText(result.shortage);
    html("jump","<b>"+label+"</b><span>"+brief+"</span>"+icon("down"));
    const head=`<div class="slip-head"><h2>${icon(selected?"sheet":!picked?"alert":"box")}${label}</h2><span>${status}</span></div>`;
    let body;
    if(error) body=`<p class="explain">${esc(error)}</p>${btn("undo","恢复有效输入","primary")}`;
    else if(!picked) body=blockedSlip();
    else if(!total) body='<div class="price">0 包　¥0</div><p>当前需求为零，无需装箱。</p>';
    else {
      const price=`<div class="price"><span><b id="parcelCount">${picked.ids.length}</b> 包</span><i></i><span><b id="totalFee">${fmt(picked.fee)}</b> 元</span><small>共 ${fmt(total)} 盒</small></div>`;
      const breakdown=`<div class="breakdown">${packing(picked,selected)}</div>`;
      const links = result.count>1n ? btn("compare",icon("compare")+"比选 "+fmt(result.count)+" 种同价拆法"+icon("more"),"link") : "";
      const intro=`<p class="explain">${explain()}</p>`;
      const action=btn("choose","选用推荐，生成交接单"+icon("arrow"),"primary");
      body = selected ? selectedSlip(price,breakdown,links) : trial ? trialSlip(price,breakdown) :
        price+intro+forecast()+breakdown+links+why()+`<div class="actions">${action}<small>仅在本机生成，不会实际发运</small></div>`;
    }
    html("slip",head+body);
  }
  function selectedSlip(price,breakdown,links) {
    const count=picked.allocation.flat().filter(Boolean).length;
    return `<p class="ticket-id">${esc(ref)}　${view.time}　拆法 ${fmt(state.selected+1n)}</p>
      ${price}${forecast()}<div class="verify">逐项核货 <b id="progress">${state.checked.length} / ${count}</b></div>
      ${breakdown}${links}
      <div class="actions">
        ${btn("download",icon("save")+"保存装箱清单","primary")}
        ${btn("revoke",icon("undo")+"撤回选用，重新分配","secondary")}
        <small>仅本地有效。更改输入将撤回本单。</small>
      </div>`;
  }
  function blockedSlip() {
    const need = result.shortage;
    const active=result.active.map((on,w)=>on?w:-1).filter(w=>w>=0);
    const closed=names.filter((_,w)=>!result.active[w]);
    const title=!active.length ? "两仓已停发" : closed.length ? closed[0]+"已截单" : "两仓合计库存不足";
    const supply=goods.map((_,g)=>view.order[g]-need[g]);
    const missing=goods.map((_,g)=>`<div class="gap-line">${unit(g)}
      <div><b>${products[g]}</b><div class="meter"><i style="width:${view.order[g]?100*supply[g]/view.order[g]:100}%"></i></div>
      <small>可供 ${fmt(supply[g])} / 需 ${fmt(view.order[g])} 盒</small></div>
      <b class="${need[g]?"short":""}">${need[g]?"缺 "+fmt(need[g])+" 盒":"足量"}</b></div>`).join("");
    const restocks=active.map(w=>btn("test", "试算"+names[w]+"补 "+fmt(sum(need))+" 盒"+icon("arrow"),"primary",w)).join("");
    const prior=[...new Set(view.cuts)].filter(t=>t<=view.time && t!=="00:00").sort().reverse()
      .map(t=>asTime(Dispatch.minutes(t)-1)).find(time=>Dispatch.solve({...view,time}).winner);
    const goBack=prior ? btn("back","回看 "+prior+" 的可发方案","secondary",prior) : "";
    return `<h3 class="problem">${title}</h3>
      <p class="explain">${active.length ? "还需"+rowText(need)+"。补齐前不出包、不计运费。" : "今日没有可用仓库，增加库存也无法发出。"}</p>
      <div class="gaps">${missing}</div>
      <div class="actions">${restocks}${goBack}</div>${why()}`;
  }
  function trialSlip(price,breakdown) {
    const w=trial.w;
    const changes=products.map((g,i)=>view.stock[w][i]!==state.input.stock[w][i] ?
      `<p>${g}　${fmt(state.input.stock[w][i])} → <b>${fmt(view.stock[w][i])} 盒</b></p>` : "").join("");
    return `${price}<div class="changes"><strong>假设${names[w]}补足缺口</strong>${changes}</div>
      ${breakdown}
      <div class="actions">
       ${btn("apply","采用试算库存"+icon("arrow"),"primary")}
       ${btn("discard","放弃试算，恢复原库存","secondary")}
       <small>采用后仍需选用方案，才会生成本地交接单。</small>
      </div>`;
  }
  function saveList() {
    const doc = [
      "装箱清单  |  本地模拟，未实际发运",ref+"  "+destination,
      "模拟发出 "+view.time+"  已选拆法 "+fmt(state.selected+1n)+"  "+picked.ids.length+" 包  "+fmt(sum(view.order))+" 盒  "+fmt(picked.fee)+" 元",
      "需求  "+view.order.map((n,g)=>base.goods[g]+" "+(demo.products?.[g]||"")+" × "+fmt(n)+" 盒").join("  /  "),
      "已勾选 "+state.checked.length+" / "+picked.allocation.flat().filter(Boolean).length+" 项",
      ...picked.ids.flatMap((w,i)=>[
        "", "包裹 "+pad(i+1)+"   "+base.names[w]+"   截单 "+view.cuts[w]+"   运费 "+fmt(view.fees[w])+" 元",
        ...picked.allocation[w].map((n,g)=>n ?
          (state.checked.includes(w+"-"+g)?"[已勾选]":"[待核对]")+" "+base.goods[g]+" "+(demo.products?.[g] || "")+" × "+fmt(n)+" 盒" : "").filter(Boolean),
        "小计 "+fmt(sum(picked.allocation[w]))+" 盒"
      ]),
      "", "本文件为导出时的静态副本。改动后请重新核对并保存，以新单替换旧单。"
    ];
    const url=URL.createObjectURL(new Blob(["\uFEFF",doc.join("\r\n")],{type:"text/plain;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download="模拟装箱清单-"+ref.replace(/[^a-zA-Z0-9一-龥_-]/g,"_")+"-"+view.time.replace(":","")+"-第"+(state.selected+1n)+"种.txt";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }

  // 比选拥有独立的游标。只有明确选用时才写入交接单。
  function openCompare(){
    cursor = state.selected ?? 0n;
    page=cursor/limit;
    const heading = "先比"+names[base.first]+"的"+goods[0]+"，再比"+goods[1]+"，件数多的在前。";
    html("sortKey",`<b>同价拆法 · ${fmt(result.count)} 种</b><small>${heading}</small>`);
    comparePage();
    $("compare").showModal();
    $("choices").querySelector('[aria-pressed="true"]')?.scrollIntoView({block:"nearest"});
  }
  function makeGrid() {
    // 只有两仓都不可省时，优先仓的两个品种才能独立取遍整个矩形。
    if(result.winner.ids.length!==2) return "";
    const w=view.first;
    const hi=result.at(0n).allocation[w], low=result.at(result.count-1n).allocation[w];
    const [rows,cols]=hi.map((n,i)=>n-low[i]+1);
    if(rows>6 || cols>4 || Math.max(...hi)>9999) return "";
    let cells='<div class="grid-label">'+names[w]+'装货</div>';
    for(let c=0;c<cols;c++) cells+='<div data-col="'+c+'">'+tag(1,goods[1]+" "+fmt(hi[1]-c))+'</div>';
    for(let r=0;r<rows;r++){
      cells+='<div data-row="'+r+'">'+tag(0,goods[0]+" "+fmt(hi[0]-r))+'</div>';
      for(let c=0;c<cols;c++){
        const i=BigInt(r*cols+c);
        const badge=i===state.selected?"已选":i===0n?"推荐":"";
        const summary="第 "+fmt(i+1n)+" 种，"+names[w]+goods[0]+" "+fmt(hi[0]-r)+" 盒，"+goods[1]+" "+fmt(hi[1]-c)+" 盒";
        cells+=`<button data-action="preview" data-value="${i}" data-r="${r}" data-c="${c}" aria-label="${summary}" title="${summary}">${fmt(i+1n)}${badge?"<small>"+badge+"</small>":""}</button>`;
      }
    }
    return '<section class="matrix" style="--cols:'+cols+'">'+cells+'</section>';
  }
  function comparePage(){
    const grid=makeGrid();
    if(grid){
      html("choices",grid);
      html("pages","");
      preview();
      return;
    }
    const first=page*limit;
    let rows="";
    for(let i=first;i<first+limit && i<result.count;i++){
      const plan=result.at(i);
      const marker=i===state.selected ? "已选" : i===0n ? "推荐" : "";
      rows+=`<button data-action="preview" data-value="${i}" aria-pressed="${i===cursor}">
        <b>${fmt(i+1n)} <small>${marker}</small></b>
        ${plan.allocation.map(row=>`<span>${tag(0,fmt(row[0]))}　${tag(1,fmt(row[1]))}</span>`).join("")}</button>`;
    }
    html("choices",`<div class="table-head"><span>序号</span>${names.map(n=>"<span>"+n+" · "+goods[0]+" / "+goods[1]+"</span>").join("")}</div>${rows}`);
    html("pages",result.count<=limit?"":btn("page","上一页","",-1,page===0n)+btn("page","下一页","",1,first+limit>=result.count));
    preview();
  }
  function preview(){
    const p=result.at(cursor);
    const against=state.selected===null?"系统建议":"已选方案";
    const diff=goods.map((_,g)=>{
      const n=p.allocation[1][g]-picked.allocation[1][g];
      if(!n) return "";
      return `<p>${tag(g,products[g])}<b>${fmt(Math.abs(n))} 盒</b>${names[n>0?0:1]} ${icon("arrow")} ${names[n>0?1:0]}</p>`;
    }).join("");
    const drawings=names.map((name,w)=>{
      const seq=p.ids.indexOf(w);
      return `<div>${Art.pack(p.allocation[w],seq+1)}
        <b>${name} · ${fmt(sum(p.allocation[w]))} 盒</b><small>${rowText(p.allocation[w]) || "不出包"}</small></div>`;
    }).join("");
    html("comparison",`<div class="trial-heading"><b>试算第 ${fmt(cursor+1n)} 种</b><span>${p.ids.length} 包 · ${fmt(p.fee)} 元</span></div>
      <div class="pair">${drawings}</div>
      <div class="diff"><strong>与${against}相比</strong>${diff||"<p>两仓分配一致</p>"}</div>
      <p class="key">${$("choices").querySelector(".matrix") ? "点格子选"+names[view.first]+"的装货量，其余自动分给"+names[1-view.first]+"。" : "每仓依次显示"+tag(0,goods[0])+"和"+tag(1,goods[1])+"的盒数。"}每种拆法费用、包数相同。</p>`);
    html("compareActions",`<span>试算不会改动${against}</span>${btn("cancel","取消试算","secondary")}${btn("select",cursor===state.selected?"已选用此拆法":"选用第 "+fmt(cursor+1n)+" 种","primary","",cursor===state.selected)}`);
    $("choices").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.value===String(cursor)));
    const selected=$("choices").querySelector('[aria-pressed="true"]');
    $("choices").querySelectorAll("[data-row],[data-col]").forEach(el=>{
      const on=el.hasAttribute("data-row") ? el.dataset.row===selected.dataset.r : el.dataset.col===selected.dataset.c;
      el.classList.toggle("on",on);
    });
  }

  const asTime = n=>pad(Math.floor(n/60))+":"+pad(n%60);
  function flash(message) {
    clearTimeout(timer);
    $("toast").hidden=!message;
    if(!message) return;
    text("toast",message);
    timer=setTimeout(()=>{$("toast").hidden=true;},2600);
  }
  function sync() {
    editBase=null;
    const input=trial?.input || state.input;
    $("timeInput").value=input.time;
    input.order.forEach((d,g)=>{ $("order-"+g).value=d; });
    names.forEach((_,w)=>{
      $("fee-"+w).value=input.fees[w];
      input.stock[w].forEach((n,g)=>{ $("stock-"+w+"-"+g).value=n; });
    });
    error="";
    $("desk").querySelectorAll("[aria-invalid]").forEach(el=>el.removeAttribute("aria-invalid"));
    update();
  }
  function update() {
    $("undo").disabled=!trial && !error && !entries.length;
    $("desk").querySelectorAll(".work button,.work input").forEach(el=>{el.disabled=!!trial;});
    $("desk").querySelectorAll('input[type="number"]').forEach(el=>{
      el.style.width=Math.max(el.id.startsWith("order")?3:5,el.value.length+1)+"ch";
      el.classList.toggle("hypothesis",!!trial && el.id.startsWith("stock-"+trial.w+"-") && Number(el.value)!==state.input.stock[trial.w][Number(el.id.slice(-1))]);
    });
    const wide=[...$("desk").querySelectorAll("input[type=number]")].some(el=>el.value.length>4);
    $("desk").classList.toggle("wide",wide);
    $("notice").hidden=!trial && !state.updated && !error;
    html("notice",error ? esc(error) : trial ?
      icon("alert")+"试算中，库存尚未修改"+btn("discard","退出试算") :
      state.updated ? icon("undo")+esc(state.updated)+btn("undo","撤销") : "");
    render();
    if(trial) $("prev").disabled=$("next").disabled=true;
    if(error) document.querySelectorAll(".cut").forEach(button=>button.disabled=true);
    document.querySelectorAll("[data-action=adjust]").forEach(button=>{
      const value=$(button.dataset.target).valueAsNumber;
      button.disabled=!!trial || (button.dataset.value==="-1"?value<=0:value>=Dispatch.LIMIT);
    });
  }
  function remember(){
    entries.push(structuredClone(state));
    if(entries.length>60) entries.shift();
  }
  function commit(input, label="输入变动") {
    remember();
    const updated=state.selected!==null ? label+"，原交接单已撤回。" : "";
    state={input,selected:null,checked:[],updated};
    trial=null; error="";
  }
  function changeField(e) {
    flash("");
    const el=e.target;
    if (el.type==="checkbox" || trial) return;
    const read=id=>$(id).valueAsNumber;
    const time=$("timeInput").value.trim();
    const m=/^(\d{1,2}):(\d{2})$/.exec(time);
    const at=m ? pad(m[1])+":"+m[2] : time;
    error=Dispatch.validTime(at) ? "" : "发出时刻应为 00:00 至 23:59。";
    $("timeInput").setAttribute("aria-invalid",!!error);
    $("desk").querySelectorAll("input[type=number]").forEach(node=>{
      const invalid=!Dispatch.validNumber(node.valueAsNumber);
      node.setAttribute("aria-invalid",invalid);
      if(invalid&&!error) error=node.getAttribute("aria-label")+"应为 0 至 10 亿的整数。";
    });
    if(!error){
      const input={...base,time:at,order:goods.map((_,i)=>read("order-"+i)),fees:names.map((_,w)=>read("fee-"+w)),
        stock:names.map((_,w)=>goods.map((_,g)=>read("stock-"+w+"-"+g)))};
      if(JSON.stringify(input)!==JSON.stringify(state.input)) {
        if(editBase!==el) {
          editBase=el;
          commit(input);
        }else{
          state={...state,input};
        }
      }
    }
    update();
  }
  let editBase=null;
  function select(i) {
    if(!result?.at(i) || trial || state.selected===i) return;
    remember();
    state={...state,selected:i,checked:[],updated:""};
    sync();
    flash("已生成本地交接单 · 第 "+fmt(i+1n)+" 种");
  }
  function undo(){
    if(trial) trial=null;
    else if(!error && entries.length) state=entries.pop();
    sync();
  }
  function shiftTime(t){
    if(!error && !trial && t!==state.input.time) {
      commit({...state.input,time:t},"发出时刻变动");
      sync();
    }
  }
  const actions={
    undo,
    jump(){ $("slip").scrollIntoView({block:"start"}); },
    reset(){
      if(JSON.stringify(state.input)!==JSON.stringify(base) || state.selected!==null) remember();
      state=empty();trial=null;sync();flash("已恢复初始输入");
    },
    adjust(_,b){
      const node=$(b.dataset.target);
      node.value=Math.min(Dispatch.LIMIT,Math.max(0,Number(node.value)+Number(b.dataset.value)));
      editBase=null;
      changeField({target:node});
    },
    prev:()=>shiftTime(asTime(Dispatch.minutes(view.time)-1)),
    next:()=>shiftTime(asTime(Dispatch.minutes(view.time)+1)),
    cut:v=>shiftTime(base.cuts[+v]),
    back:v=>shiftTime(v),
    choose:()=>select(0n),
    revoke(){
      remember();state={...state,selected:null,checked:[],updated:""};sync();flash("交接单已撤回");
    },
    download:saveList,
    compare:openCompare,
    page(v){page+=BigInt(v);cursor=page*limit;comparePage();$("choices").scrollTop=0;},
    preview(v){cursor=BigInt(v);preview();},
    cancel:()=>$("compare").close(),
    select(){$("compare").close();select(cursor);},
    test(v){
      const w=Number(v), input=structuredClone(state.input);
      input.stock[w]=input.stock[w].map((n,g)=>n+result.shortage[g]);
      trial={w,input};sync();
    },
    apply(){commit(trial.input);sync();flash("已采用试算库存，请核对新方案");},
    discard(){trial=null;sync();}
  };
  build();
  $("desk").addEventListener("focusin",e=>{
    if(e.target.matches("input:not([type=checkbox])")) editBase=null;
  });
  $("desk").addEventListener("input",changeField);
  $("desk").addEventListener("change",e=>{
    const k=e.target.dataset.line;
    if(k) {
      remember();
      state.checked=e.target.checked ? state.checked.concat(k) : state.checked.filter(v=>v!==k);
      text("progress",state.checked.length+" / "+picked.allocation.flat().filter(Boolean).length);
      $("undo").disabled=false;
    }
  });
  document.addEventListener("click",e=>{
    const button=e.target.closest("button[data-action]");
    if(!button || button.disabled) return;
    flash("");
    actions[button.dataset.action](button.dataset.value,button);
  });
  sync();
})();
