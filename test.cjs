const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
(async () => {
 const browser=await chromium.launch({executablePath:process.env.CHROME || undefined});
 const url=process.env.URL_TEST || 'http://127.0.0.1:18412/';
 try {
  for(const width of [1320,360]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(10000);
   const click=name=>page.getByRole('button',{name,exact:true}).first().click();
   const has=text=>page.getByText(text,{exact:true}).first().waitFor();
   await page.goto(url);
   await has('Open roles');
   await page.fill('#search','Platform');
   await has('Platform Engineer');
   await click('Recruiter');
   await click('New job');
   await page.fill('#title','Test automation');
   await page.fill('#city','Cary');
   await page.fill('#description','Design quality gates and review automated browser tests.');
   await click('Publish');
   await has('Test automation');
   await click('Candidate');
   await page.fill('#search','Test automation');
   await click('Apply');
   await page.setInputFiles('#resume',{name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a PDF')});
   await has('Choose a PDF up to 2 MB.');
   await page.setInputFiles('#resume',{name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.5\n%%EOF')});
   await has('test.pdf');
   await click('Submit application');
   await has('Applied');
   await click('Recruiter');
   await click('Pipeline');
   await has('Alex Rivera');
   await click('Shortlist');
   await has('Shortlisted');
   await click('Schedule interview');
   await page.fill('#when','2036-05-12T13:00');
   await click('Confirm interview');
   await has('Interview scheduled');
   await click('Candidate');
   await click('My applications');
   await has('Interview scheduled');
   await click('Español');
   await has('Entrevista programada');
   await page.reload();
   await click('Mis postulaciones');
   await has('Entrevista programada');
   assert.equal(await page.locator('html').getAttribute('lang'),'es');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await click('English');
   await has('Interview scheduled');
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS HireFlow',width);
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
