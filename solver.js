"use strict";

const Dispatch = (() => {
  const LIMIT = 1_000_000_000;
  const pair = a => Array.isArray(a) && a.length === 2;
  const validNumber = n => Number.isInteger(n) && n >= 0 && n <= LIMIT;
  const validTime = t => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const sum = a => a[0] + a[1];
  const gap = (demand, stock) => demand.map((n, g) => Math.max(0, n - stock[g]));

  function fromData(data) {
    const goods = Object.keys(data?.order ?? {});
    const sites = data?.warehouses;
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    check(pair(goods) && pair(sites) && data.maxParcelsPerWarehouse === 1, "需要两种货、两个仓，每仓限一包。");
    const names = sites.map(w => w?.name);
    check([...names, ...goods].every(s => typeof s === "string" && s.trim()) && names[0] !== names[1], "请检查商品和仓库名称。");
    const rank = data.tieBreak;
    check(pair(rank) && names.every(n => rank.includes(n)), "仓序须各列出两个仓名一次。");
    const cuts = sites.map(w => w.until);
    check([data.time, ...cuts].every(validTime), "时刻须为 00:00 至 23:59。");
    const order = goods.map(g => data.order[g]);
    const stock = sites.map(w => goods.map(g => w.stock?.[g]));
    const fees = sites.map(w => w.feeYuan);
    check([...order, ...stock.flat(), ...fees].every(validNumber), "数量和单包费用须为 0 至 10 亿的整数。");
    return {goods, names, cuts, order, stock, fees, time:data.time, first:names.indexOf(rank[0])};
  }

  // 两仓都出包时，每个品种在优先仓的件数落在独立的闭区间。
  // 按商品序降序排列，首尾恰好是可能出现空包的两个角，须剔除。
  function splitRange(order, a, b) {
    const low = gap(order, b);
    const high = order.map((d, g) => Math.min(d, a[g]));
    if (!sum(order) || low.some((v, g) => v > high[g])) return null;
    const [rows, cols] = high.map((n, i) => BigInt(n - low[i] + 1));
    const skip = sum(high) === sum(order) ? 1n : 0n;
    const count = rows * cols - skip - (sum(low) === 0 ? 1n : 0n);
    if (!count) return null;
    return {
      count,
      at(i) {
        const p = i + skip;
        return [high[0] - Number(p / cols), high[1] - Number(p % cols)];
      }
    };
  }

  function solve(input) {
    const {order, stock, fees, time, cuts, first} = input;
    const active = cuts.map(t => time < t);
    const available = stock.map((row, w) => active[w] ? row : [0, 0]);
    const combine = ids => order.map((_, g) => ids.reduce((n, i) => n + available[i][g], 0));
    const shortage = gap(order, combine([0, 1]));
    const other = 1 - first;

    function candidate(ids) {
      const closed = ids.filter(i => !active[i]);
      const missing = gap(order, combine(ids));
      const fail = {ids, closed, missing, count:0n};
      if (closed.length || sum(missing) || (!sum(order) && ids.length)) return fail;
      const range = ids.length === 2 && splitRange(order, stock[first], stock[other]);
      if (ids.length === 2 && !range) return fail;
      const fee = ids.reduce((n, i) => n + fees[i], 0);
      function allocation(i) {
        const a = range ? range.at(i) : ids.includes(first) ? order : [0, 0];
        const b = order.map((d, g) => d - a[g]);
        return first === 0 ? [a, b] : [b, a];
      }
      return {ids, fee, count:range ? range.count : 1n, allocation};
    }

    // 两个单仓若都能独立发齐，同价时先列优先仓，即分配向量的字典序降序。
    const choices = sum(order) ? [[first], [other], [first, other]] : [[]];
    const candidates = choices.map(candidate).sort((a, b) => {
      if (!a.count || !b.count) return Number(!!b.count) - Number(!!a.count);
      return a.ids.length - b.ids.length || a.fee - b.fee;
    });
    const winner = candidates[0].count ? candidates[0] : null;
    const tied = candidates.filter(c => c.count && c.ids.length === winner.ids.length && c.fee === winner.fee);
    const count = tied.reduce((n, c) => n + c.count, 0n);
    function at(index) {
      for (const c of tied) {
        if (index >= 0n && index < c.count) return {ids:c.ids, fee:c.fee, allocation:c.allocation(index)};
        index -= c.count;
      }
      return null;
    }
    return {active, available, shortage, candidates, winner, count, at};
  }

  return {fromData, solve, minutes, validNumber, validTime, LIMIT};
})();
