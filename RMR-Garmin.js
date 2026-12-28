// RMR BLACK • Scriptable companion. Run once in Scriptable to set up.
// Use Run Script parameter "sync" from Shortcuts. Returns JSON text.
const keyName='RMR8.Garmin.Personal',cacheName=keyName+'.access'
const host='https://personal.connectapi.garmin.com'
async function request(path,auth,method='GET'){
 const r=new Request(host+path)
 r.method=method;r.headers={Authorization:auth,Accept:'application/json'}
 r.timeoutInterval=12;r.onRedirect=()=>null
 let body=await r.loadString()
 if(r.response.statusCode!==200)throw Error('Garmin HTTP '+r.response.statusCode)
 return JSON.parse(body)
}
async function sync(){
 if(!Keychain.contains(keyName))throw Error('Open RMR Garmin in Scriptable to enter your personal key.')
 let cache=Keychain.contains(cacheName)?JSON.parse(Keychain.get(cacheName)):{}
 if(!cache.token||cache.until<Date.now()){
 const v=await request('/personalapitoken-service/personal-api/personal-api-key/token','ApiKey '+Keychain.get(keyName),'POST')
 const token=v.accessToken||v.access_token||v.token||(typeof v==='string'?v:null)
 if(!token)throw Error('Garmin did not return a recognized token.')
 cache={token,until:Date.now()+23*3600000};Keychain.set(cacheName,JSON.stringify(cache))
 }
 const f=new DateFormatter();f.dateFormat='yyyy-MM-dd';f.locale='en_US_POSIX'
 const date=f.string(new Date()),out={source:'RMR Garmin 8',date,at:Date.now()}
 function put(k,x,scale=1){if(typeof x==='number'&&Number.isFinite(x)&&x>0)out[k]=Math.round(x/scale*100)/100}
 let failures=[]
 for(let path of ['/usersummary-service/usersummary/daily?calendarDate='+date,'/sleep-service/sleep/dailySleep?date='+date,'/hrv-service/hrv/'+date]){
 try{
 const raw=await request(path,'Bearer '+cache.token),d=raw.hrvSummary||raw
 if(d.calendarDate!==date)continue
 put('steps',d.totalSteps);put('active',d.activeKilocalories);put('pulse',d.restingHeartRate)
 put('stress',d.averageStressLevel);put('battery',d.bodyBatteryMostRecentValue);put('hrv',d.lastNightAvg)
 put('sleep',d.sleepTimeSeconds,3600)
 for(let k of ['deep','light','rem'])put(k,d[k+'SleepSeconds'],60)
 put('awake',d.awakeSleepSeconds,60)
 }catch(e){if(String(e).includes('401')&&Keychain.contains(cacheName))Keychain.remove(cacheName);failures.push(String(e.message).match(/HTTP \d+/)?.[0]||'unavailable')}
 }
 if(Object.keys(out).length===3)throw Error('No current readings. Check watch sync and key. '+failures.join(', '))
 return JSON.stringify(out)
}
async function run(){
 if(args.shortcutParameter==='sync'){Script.setShortcutOutput(await sync());return}
 const a=new Alert();a.title='RMR Garmin';a.message='Personal API key stays in Scriptable Keychain. Only readings go to the shortcut.'
 a.addAction('Enter or replace key');a.addAction('Test connection');a.addDestructiveAction('Forget key');a.addCancelAction('Cancel')
 const i=await a.presentAlert();if(i<0)return
 if(i===1){let x=JSON.parse(await sync());await QuickLook.present('Received '+(Object.keys(x).length-3)+' readings for '+x.date);return}
 if(i===0){
 const b=new Alert();b.title='Garmin Personal API';b.addSecureTextField('Personal key');b.addAction('Save');b.addCancelAction('Cancel')
 if(await b.presentAlert()<0)return
 const key=b.textFieldValue(0).trim();if(!key||/\s/.test(key))throw Error('Check key format')
 Keychain.set(keyName,key)
 }else if(Keychain.contains(keyName))Keychain.remove(keyName)
 if(Keychain.contains(cacheName))Keychain.remove(cacheName)
}
await run()
Script.complete()
