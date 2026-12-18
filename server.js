require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(__dirname));
const pool = mysql.createPool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'bizlink_db',waitForConnections:true,connectionLimit:10,dateStrings:true});
const num = v => Number(v||0);
app.get('/api/health', async (_req,res)=>{try{const [r]=await pool.query('SELECT DATABASE() AS database_name');res.json({ok:true,...r[0]});}catch(e){res.status(500).json({ok:false,error:e.message});}});
app.get('/api/state', async (_req,res)=>{
 try {
  const [[products],[sales],[items],[entries],[moves],[logs]] = await Promise.all([
   pool.query('SELECT product_id,sku,name,category,cost,price,quantity,reorder_level FROM products ORDER BY product_id'),
   pool.query('SELECT sale_id,receipt_no,sale_date,sale_time,cashier_name,total,total_cost,payment_method FROM sales ORDER BY sale_id'),
   pool.query('SELECT sale_id,product_id,product_name,quantity,selling_price,unit_cost FROM sale_items ORDER BY sale_item_id'),
   pool.query('SELECT entry_id,entry_date,entry_type,amount,description FROM accounting_entries ORDER BY entry_id'),
   pool.query('SELECT product_name,movement_type,quantity,reference_note FROM stock_movements ORDER BY movement_id'),
   pool.query('SELECT user_name,action,details,log_time FROM activity_logs ORDER BY log_id DESC LIMIT 60')
  ]);
  const saleRows=sales.map(s=>({id:s.sale_id,rcpt:s.receipt_no,date:s.sale_date,time:s.sale_time,cashier:s.cashier_name,total:num(s.total),cost:num(s.total_cost),method:s.payment_method,items:items.filter(i=>i.sale_id===s.sale_id).map(i=>({id:i.product_id,name:i.product_name,qty:i.quantity,price:num(i.selling_price),cost:num(i.unit_cost)}))}));
  const state={products:products.map(p=>({id:p.product_id,sku:p.sku,name:p.name,cat:p.category,cost:num(p.cost),price:num(p.price),qty:p.quantity,reorder:p.reorder_level})),sales:saleRows,entries:entries.map(e=>({id:e.entry_id,date:e.entry_date,type:e.entry_type,amount:num(e.amount),desc:e.description})),moves:moves.map(m=>({product:m.product_name,type:m.movement_type,qty:m.quantity,ref:m.reference_note})),logs:logs.map(l=>({t:l.log_time,by:l.user_name,action:l.action,data:l.details})),n:{sale:Math.max(0,...sales.map(s=>s.sale_id))+1,entry:Math.max(0,...entries.map(e=>e.entry_id))+1,prod:Math.max(0,...products.map(p=>p.product_id))+1}};
  res.json(state);
 } catch(e){res.status(500).json({error:e.message});}
});
app.put('/api/state', async (req,res)=>{
 const s=req.body; if(!s||!Array.isArray(s.products)||!Array.isArray(s.sales)||!Array.isArray(s.entries)||!Array.isArray(s.moves)||!Array.isArray(s.logs)) return res.status(400).json({error:'Invalid BizLink state.'});
 const c=await pool.getConnection();
 try {
  await c.beginTransaction(); await c.query('SET FOREIGN_KEY_CHECKS=0');
  for(const t of ['activity_logs','stock_movements','accounting_entries','sale_items','sales','products']) await c.query(`DELETE FROM ${t}`);
  await c.query('ALTER TABLE products AUTO_INCREMENT=1');
  const pids=new Map();
  for(const p of s.products){const [r]=await c.query('INSERT INTO products (sku,name,category,cost,price,quantity,reorder_level) VALUES (?,?,?,?,?,?,?)',[p.sku,p.name,p.cat||'General',num(p.cost),num(p.price),num(p.qty),num(p.reorder)]);pids.set(String(p.id),r.insertId);}
  const [users]=await c.query('SELECT user_id,name FROM users'); const uidByName=new Map(users.map(u=>[u.name,u.user_id]));
  const saleMap=new Map();
  for(const sale of s.sales){const cashierId=uidByName.get(sale.cashier)||null;const [r]=await c.query('INSERT INTO sales (receipt_no,sale_date,sale_time,cashier_id,cashier_name,total,total_cost,payment_method,amount_paid,change_amount) VALUES (?,?,?,?,?,?,?,?,?,?)',[sale.rcpt,sale.date,sale.time,cashierId,sale.cashier||'System',num(sale.total),num(sale.cost),sale.method||'cash',num(sale.total),0]);saleMap.set(String(sale.id),r.insertId);
   for(const it of (sale.items||[])) await c.query('INSERT INTO sale_items (sale_id,product_id,product_name,quantity,selling_price,unit_cost) VALUES (?,?,?,?,?,?)',[r.insertId,pids.get(String(it.id))||null,it.name,num(it.qty),num(it.price),num(it.cost)]);
  }
  for(const e of s.entries){const m=String(e.desc||'').match(/Sale (RCPT-[^ ]+)/);let sid=null;if(m){const found=s.sales.find(x=>x.rcpt===m[1]);if(found)sid=saleMap.get(String(found.id));}await c.query('INSERT INTO accounting_entries (entry_date,entry_type,amount,description,sale_id) VALUES (?,?,?,?,?)',[e.date,e.type,num(e.amount),e.desc||'',sid]);}
  for(const m of s.moves){const product=s.products.find(p=>p.name===m.product);await c.query('INSERT INTO stock_movements (product_id,product_name,movement_type,quantity,reference_note) VALUES (?,?,?,?,?)',[product?pids.get(String(product.id)):null,m.product,m.type,num(m.qty),m.ref||null]);}
  for(const l of s.logs.slice(0,60)){const uid=uidByName.get(l.by)||null;await c.query('INSERT INTO activity_logs (user_id,user_name,action,details,log_time) VALUES (?,?,?,?,?)',[uid,l.by||'system',l.action||'ACTIVITY',l.data?JSON.stringify(l.data):null,l.t?new Date(l.t.replace(' ','T')):new Date()]);}
  await c.query('SET FOREIGN_KEY_CHECKS=1');await c.commit();res.json({ok:true});
 } catch(e){await c.rollback();try{await c.query('SET FOREIGN_KEY_CHECKS=1')}catch{}res.status(500).json({error:e.message});} finally{c.release();}
});
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log(`BizLink running at http://localhost:${port}`));
