"use strict";exports.id=9820,exports.ids=[9820],exports.modules={9820:(e,t,s)=>{s.d(t,{HI:()=>E,q4:()=>n,findSellerByUserId:()=>r,Nj:()=>d,nK:()=>i,RX:()=>c,AA:()=>l});var a=s(2760);function u(e){return{id:Number(e.id),userId:null!==e.user_id?Number(e.user_id):null,shopName:e.shop_name,status:e.status,createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}async function r(e,t){let s=t??(0,a.M)(),[r]=await s.execute(`SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers
     WHERE user_id = ?
     LIMIT 1`,[e]);return r.length?u(r[0]):null}async function n(e,t){let s=t??(0,a.M)(),[r]=await s.execute(`SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers
     WHERE id = ?
     LIMIT 1`,[e]);return r.length?u(r[0]):null}async function i(e,t){let s=t??(0,a.M)(),r=(e.page-1)*e.limit,n=[],i=[];e.status&&(n.push("status = ?"),i.push(e.status));let d=n.length?`WHERE ${n.join(" AND ")}`:"",[l]=await s.execute(`SELECT COUNT(*) AS total FROM sellers ${d}`,i),c=Number(l[0]?.total??0),[E]=await s.execute(`SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers ${d}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,[...i,e.limit,r]);return{items:E.map(u),total:c}}async function d(e,t){let[s]=await e.execute(`INSERT INTO sellers (user_id, shop_name, status)
     VALUES (?, ?, ?)`,[t.userId,t.shopName,t.status]);return s.insertId}async function l(e,t,s){let[a]=await e.execute("UPDATE sellers SET status = ? WHERE id = ?",[s,t]);return 1===a.affectedRows}async function c(e,t,s){let[a]=await e.execute("UPDATE sellers SET shop_name = ? WHERE id = ?",[s,t]);return 1===a.affectedRows}async function E(e,t){let[s]=await e.execute("DELETE FROM sellers WHERE id = ?",[t]);return 1===s.affectedRows}}};