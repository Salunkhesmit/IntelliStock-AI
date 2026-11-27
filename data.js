/* ALL DEMO DATA lives here. Edit freely; nothing is real. */
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun'];
const WH = ['Mumbai WH','Delhi WH','Bangalore WH','Chennai WH'];
const CATS = ['Electronics','Accessories','Stationery','Furniture'];
const DATA = {
  products: [
    {id:'P001',name:'Laptop',category:'Electronics',sku:'LAP001',price:55000,stock:120,reorder:50,warehouse:'Mumbai WH'},
    {id:'P002',name:'Mouse',category:'Accessories',sku:'MOU002',price:500,stock:45,reorder:50,warehouse:'Delhi WH'},
    {id:'P003',name:'Keyboard',category:'Accessories',sku:'KEY003',price:1200,stock:0,reorder:30,warehouse:'Bangalore WH'},
    {id:'P004',name:'Monitor',category:'Electronics',sku:'MON004',price:12000,stock:60,reorder:50,warehouse:'Chennai WH'},
    {id:'P005',name:'Printer',category:'Electronics',sku:'PRI005',price:8500,stock:22,reorder:30,warehouse:'Mumbai WH'},
    {id:'P006',name:'Office Chair',category:'Furniture',sku:'CHR006',price:6500,stock:35,reorder:20,warehouse:'Delhi WH'},
    {id:'P007',name:'Notebook Pack',category:'Stationery',sku:'NOT007',price:250,stock:300,reorder:100,warehouse:'Chennai WH'}
  ],
  reorder: [
    {id:'P001',name:'Laptop',category:'Electronics',stock:10,demand:120,qty:100,priority:'High'},
    {id:'P002',name:'Mouse',category:'Accessories',stock:5,demand:80,qty:75,priority:'High'},
    {id:'P003',name:'Keyboard',category:'Accessories',stock:8,demand:60,qty:60,priority:'Medium'},
    {id:'P004',name:'Monitor',category:'Electronics',stock:12,demand:90,qty:80,priority:'Medium'},
    {id:'P005',name:'Printer',category:'Electronics',stock:18,demand:40,qty:30,priority:'Low'}
  ],
  warehouses: [
    {id:'W001',name:'Mumbai WH',location:'Mumbai',stock:8420,used:70,status:'Active',x:30,y:55},
    {id:'W002',name:'Delhi WH',location:'Delhi',stock:6580,used:60,status:'Active',x:45,y:15},
    {id:'W003',name:'Bangalore WH',location:'Bangalore',stock:5320,used:50,status:'Active',x:60,y:72},
    {id:'W004',name:'Chennai WH',location:'Chennai',stock:5360,used:55,status:'Active',x:78,y:80}
  ],
  transfers: [
    {id:'T001',product:'Laptop',from:'Mumbai',to:'Delhi',qty:50,date:'2026-10-15',status:'In Transit'},
    {id:'T002',product:'Mouse',from:'Delhi',to:'Bangalore',qty:100,date:'2026-10-14',status:'Completed'},
    {id:'T003',product:'Monitor',from:'Chennai',to:'Mumbai',qty:30,date:'2026-10-12',status:'Completed'},
    {id:'T004',product:'Keyboard',from:'Bangalore',to:'Delhi',qty:75,date:'2026-10-10',status:'Cancelled'},
    {id:'T005',product:'Printer',from:'Mumbai',to:'Chennai',qty:40,date:'2026-10-08',status:'Completed'}
  ],
  alerts: [
    {id:'A001',message:'Laptop stock is below reorder level',type:'Low Stock',product:'Laptop',date:'2026-10-15 10:30',status:'Unread'},
    {id:'A002',message:'Mouse demand may increase by 20%',type:'Forecast',product:'Mouse',date:'2026-10-15 09:15',status:'Unread'},
    {id:'A003',message:'Reorder suggested for Keyboard',type:'Reorder',product:'Keyboard',date:'2026-10-14 16:20',status:'Read'},
    {id:'A004',message:'Warehouse capacity 90% used',type:'System',product:'Mumbai WH',date:'2026-10-14 14:05',status:'Read'},
    {id:'A005',message:'Monitor is out of stock',type:'Low Stock',product:'Monitor',date:'2026-10-14 11:40',status:'Read'}
  ],
  users: [
    {id:'U001',name:'Admin',email:'admin@gmail.com',role:'Admin',warehouse:'All',status:'Active',login:'2026-10-15 10:20'},
    {id:'U002',name:'Rahul Sharma',email:'rahul@gmail.com',role:'Manager',warehouse:'Mumbai WH',status:'Active',login:'2026-10-14 16:30'},
    {id:'U003',name:'Priya Patel',email:'priya@gmail.com',role:'Staff',warehouse:'Delhi WH',status:'Active',login:'2026-10-14 14:10'},
    {id:'U004',name:'Amit Singh',email:'amit@gmail.com',role:'Viewer',warehouse:'Bangalore WH',status:'Inactive',login:'2026-10-12 11:45'},
    {id:'U005',name:'Sneha Verma',email:'sneha@gmail.com',role:'Staff',warehouse:'Chennai WH',status:'Active',login:'2026-10-11 09:20'}
  ],
  suppliers: [
    {id:'S001',name:'ABC Electronics',contact:'Rohit Mehta',email:'rohit@abc.com',phone:'9876543210',category:'Electronics',status:'Active'},
    {id:'S002',name:'Global Supplies',contact:'Raj Kumar',email:'raj@globals.com',phone:'7654321098',category:'Accessories',status:'Active'},
    {id:'S003',name:'Elite Traders',contact:'Sunil Yadav',email:'sunil@elite.com',phone:'6543210987',category:'Stationery',status:'Active'},
    {id:'S004',name:'Tech World',contact:'Neha Singh',email:'neha@techworld.com',phone:'9123456780',category:'Furniture',status:'Inactive'},
    {id:'S005',name:'Mega Distributors',contact:'Vikram Das',email:'vikram@mega.com',phone:'9988776655',category:'Electronics',status:'Active'}
  ],
  reports: [
    {id:'R001',name:'Inventory Summary',type:'Inventory',period:'Last 6 Months',date:'2026-10-15 10:30',status:'Completed'},
    {id:'R002',name:'Low Stock Report',type:'Stock',period:'Last 1 Month',date:'2026-10-14 16:20',status:'Completed'},
    {id:'R003',name:'Forecast vs Actual',type:'Forecast',period:'Last 6 Months',date:'2026-10-12 11:15',status:'Completed'}
  ],
  perf: [
    {id:'P001',name:'Laptop',category:'Electronics',warehouse:'Mumbai',stock:120,demand:200,turnover:5.2,status:'High'},
    {id:'P002',name:'Mouse',category:'Accessories',warehouse:'Delhi',stock:25,demand:75,turnover:3.1,status:'Medium'},
    {id:'P003',name:'Keyboard',category:'Accessories',warehouse:'Bangalore',stock:0,demand:50,turnover:4.0,status:'Low'},
    {id:'P004',name:'Monitor',category:'Electronics',warehouse:'Chennai',stock:60,demand:120,turnover:2.4,status:'Medium'},
    {id:'P005',name:'Printer',category:'Electronics',warehouse:'Mumbai',stock:22,demand:70,turnover:1.8,status:'Low'}
  ],
  // Fake chart numbers
  stockIn:[5000,8000,9000,12000,14000,15500], stockOut:[4000,6500,7000,8500,9500,11000],
  catShare:[35,25,15,15,10], catLabels:['Electronics','Accessories','Stationery','Furniture','Others'],
  forecast: { // per product: actual (first 4 months) + predicted (all 6) – demo values only
    Laptop:{cat:'Electronics',stock:120,total:1200,conf:92,actual:[60,90,110,130],pred:[65,95,120,150,185,220]},
    Monitor:{cat:'Electronics',stock:60,total:800,conf:88,actual:[40,55,70,85],pred:[42,60,78,100,125,150]},
    Printer:{cat:'Electronics',stock:22,total:500,conf:85,actual:[20,28,35,40],pred:[22,30,40,55,70,85]},
    Mouse:{cat:'Accessories',stock:45,total:640,conf:90,actual:[70,80,90,100],pred:[72,85,98,112,125,140]}
  },
  insights:[['up','Laptop demand may increase by 20% next month.','success'],['exclamation-triangle','Mouse stock is running low in Delhi warehouse.','warning'],['info-circle','Consider reordering Keyboards (high demand).','primary']],
  activity:[['plus-circle','Added product - Laptop (50 units)','1 hour ago','success'],['arrow-left-right','Transfer - Mouse (Delhi → Mumbai)','2 hours ago','primary'],['exclamation-triangle','Low stock alert - Monitor (10 units left)','3 hours ago','danger']]
};