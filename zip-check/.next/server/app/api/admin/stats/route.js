"use strict";(()=>{var e={};e.id=6553,e.ids=[6553],e.modules={2934:e=>{e.exports=require("next/dist/client/components/action-async-storage.external.js")},4580:e=>{e.exports=require("next/dist/client/components/request-async-storage.external.js")},5869:e=>{e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},8893:e=>{e.exports=require("buffer")},4770:e=>{e.exports=require("crypto")},7702:e=>{e.exports=require("events")},3317:e=>{e.exports=require("net")},5816:e=>{e.exports=require("process")},6162:e=>{e.exports=require("stream")},4026:e=>{e.exports=require("string_decoder")},5346:e=>{e.exports=require("timers")},2452:e=>{e.exports=require("tls")},7360:e=>{e.exports=require("url")},1764:e=>{e.exports=require("util")},1568:e=>{e.exports=require("zlib")},6005:e=>{e.exports=require("node:crypto")},5714:e=>{e.exports=require("node:diagnostics_channel")},3964:(e,t,r)=>{r.r(t),r.d(t,{originalPathname:()=>m,patchFetch:()=>N,requestAsyncStorage:()=>l,routeModule:()=>c,serverHooks:()=>A,staticGenerationAsyncStorage:()=>S});var a={};r.r(a),r.d(a,{GET:()=>p});var i=r(9303),s=r(8716),n=r(670),o=r(4738),u=r(5900),E=r(2760);async function d(){let e=(0,E.M)(),[[t]]=await e.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(is_active = 1), 0) AS active
    FROM products
  `),[[r]]=await e.query(`
    SELECT COUNT(*) AS cnt
    FROM product_skus s
    INNER JOIN products p ON p.id = s.product_id
    WHERE s.is_active = 1
      AND p.is_active = 1
      AND (s.stock_quantity - s.reserved_quantity) <= p.low_stock
  `),[[a]]=await e.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(status = 'pending'), 0) AS pending,
      COALESCE(SUM(status = 'paid'), 0) AS paid,
      COALESCE(SUM(status = 'shipped'), 0) AS shipped,
      COALESCE(SUM(status = 'delivered'), 0) AS delivered,
      COALESCE(SUM(needs_reconciliation = 1), 0) AS needsReconciliation
    FROM orders
  `),[[i]]=await e.query(`
    SELECT
      COALESCE(SUM(reservation_status = 'active'), 0) AS active,
      COALESCE(SUM(reservation_status = 'expired_paid'), 0) AS expiredPaid
    FROM orders
  `),[[s]]=await e.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(role = 'owner' OR role = 'admin'), 0) AS admins,
      COALESCE(SUM(role = 'customer'), 0) AS customers
    FROM users
  `),[[n]]=await e.query(`
    SELECT
      COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS totalPaid,
      COALESCE(SUM(CASE WHEN payment_status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END), 0) AS last30Days
    FROM orders
  `);return{products:{total:Number(t?.total??0),active:Number(t?.active??0),lowStock:Number(r?.cnt??0)},orders:{total:Number(a?.total??0),pending:Number(a?.pending??0),paid:Number(a?.paid??0),shipped:Number(a?.shipped??0),delivered:Number(a?.delivered??0),needsReconciliation:Number(a?.needsReconciliation??0)},reservations:{active:Number(i?.active??0),expiredPaid:Number(i?.expiredPaid??0)},users:{total:Number(s?.total??0),admins:Number(s?.admins??0),customers:Number(s?.customers??0)},revenue:{totalPaid:Number(n?.totalPaid??0),last30Days:Number(n?.last30Days??0)}}}async function p(){try{await (0,u.kF)();let e=await d();return(0,o.ok)(e)}catch(e){return(0,o.S)(e)}}let c=new i.AppRouteRouteModule({definition:{kind:s.x.APP_ROUTE,page:"/api/admin/stats/route",pathname:"/api/admin/stats",filename:"route",bundlePath:"app/api/admin/stats/route"},resolvedPagePath:"D:\\saira-next v4\\src\\app\\api\\admin\\stats\\route.ts",nextConfigOutput:"standalone",userland:a}),{requestAsyncStorage:l,staticGenerationAsyncStorage:S,serverHooks:A}=c,m="/api/admin/stats/route";function N(){return(0,n.patchFetch)({serverHooks:A,staticGenerationAsyncStorage:S})}},1042:(e,t,r)=>{r.d(t,{XL:()=>n,bG:()=>s,bH:()=>E,i4:()=>a,iF:()=>i,sx:()=>o,y3:()=>u});let a={OWNER:"owner",ADMIN:"admin",OPERATOR:"operator",SELLER:"seller",CUSTOMER:"customer"},i={PENDING:"pending",PAID:"paid",PROCESSING:"processing",SHIPPED:"shipped",DELIVERED:"delivered",FAILED:"failed",CANCELLED:"cancelled"},s={PENDING:"pending",PAID:"paid",FAILED:"failed",REFUNDED:"refunded"},n={ZIBAL:"zibal",COD:"cod"},o={POST:"post",COURIER:"courier",PICKUP:"pickup"},u={PRODUCTS_VIEW:"products:view",PRODUCTS_MANAGE:"products:manage",ORDERS_VIEW:"orders:view",ORDERS_MANAGE:"orders:manage",USERS_VIEW:"users:view",USERS_MANAGE:"users:manage",SELLERS_VIEW:"sellers:view",SELLERS_MANAGE:"sellers:manage",MAGAZINE_VIEW:"magazine:view",MAGAZINE_MANAGE:"magazine:manage",SETTINGS_VIEW:"settings:view",SETTINGS_MANAGE:"settings:manage",STATS_VIEW:"stats:view",AUDIT_VIEW:"audit:view"},E={RESERVE:"reserve",RELEASE:"release",CONVERT:"convert",ADJUSTMENT:"adjustment",RESTOCK:"restock"}},5900:(e,t,r)=>{r.d(t,{m5:()=>p,vh:()=>E,kF:()=>l,MZ:()=>c,Ql:()=>S,Vc:()=>d});var a=r(7730),i=r(1042);let s=Object.values(i.y3),n={owner:s,admin:s,operator:[i.y3.ORDERS_VIEW,i.y3.ORDERS_MANAGE,i.y3.PRODUCTS_VIEW,i.y3.MAGAZINE_VIEW],seller:[i.y3.PRODUCTS_VIEW,i.y3.PRODUCTS_MANAGE,i.y3.ORDERS_VIEW],customer:[]};var o=r(7182),u=r(5168);async function E(){let e=(0,u.UQ)();return e?o.O.getUserFromStoreToken(e):null}async function d(){let e=await E();if(!e)throw a.g.unauthorized("ابتدا وارد حساب کاربری شوید");return e}async function p(){let e=(0,u.kB)();return e?o.O.getUserFromPanelToken(e):null}async function c(){let e=await p();if(!e)throw a.g.unauthorized("ابتدا به پنل وارد شوید");return e}async function l(){let e=await c();if("owner"!==e.role&&"admin"!==e.role)throw new a.g("دسترسی غیرمجاز",403,"FORBIDDEN");return e}async function S(e){let t=await c(),{findUserByIdInternal:o}=await Promise.resolve().then(r.bind(r,4887)),u=await o(t.id);if(!u)throw a.g.unauthorized("کاربر یافت نشد");if(!(function(e,t){if(e===i.i4.OWNER)return s;if(e===i.i4.ADMIN||e===i.i4.OPERATOR){let r=function(e){if(!e)return[];if(Array.isArray(e))return e;try{let t=JSON.parse(e);return Array.isArray(t)?t:[]}catch{return[]}}(t);return r.length>0?r:n[e]??[]}return e===i.i4.SELLER?n.seller??[]:[]})(u.role,u.permissionsJson).includes(e))throw new a.g("دسترسی لازم را ندارید",403,"FORBIDDEN");return t}}};var t=require("../../../../webpack-runtime.js");t.C(e);var r=e=>t(t.s=e),a=t.X(0,[9276,7254,3785,5972,8899,9426],()=>r(3964));module.exports=a})();