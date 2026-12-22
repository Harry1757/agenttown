// Use an isolated browser context and a normal server with an empty session directory.
async (page, origin='http://127.0.0.1:8869') => {
  await page.setViewportSize({width:1280,height:720});
  await page.goto(origin);
  await page.waitForSelector('#demo-start');
  const storage = () => page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  const before = await storage();
  const liveRequests = [];
  const track = request => {
    if (['/events','/api/usage'].includes(new URL(request.url()).pathname)) liveRequests.push(request.url());
  };
  page.on('request', track);
  try {
    await page.click('#demo-start');
    await page.waitForFunction(()=>window.townAdventure && SHEETS.dungeon.img && Object.keys(avatars).length===2);
    const menu = page.locator('.task-button').filter({hasText:'메뉴 색상 바꾸기'});
    const checkStep = async (role,label) => {
      await page.waitForFunction(role=>{
        const actor=Object.values(avatars).find(a=>a.sid==='menu');
        return actor?.role===role && !actor.travelFrom && !actor.route?.length;
      },role);
      if (!(await menu.innerText()).includes(label)) throw Error('Expected '+label);
    };
    await checkStep('frontend','작업 중');
    await page.click('#demo-next');
    await checkStep('waiting','내 응답 필요');
    await page.click('#demo-next');
    await checkStep('frontend','작업 중');
    await menu.click();
    if (await page.locator('#open-selected, #dismiss-selected').count()) throw Error('Live task controls in demo');
    await page.click('#star-selected');
    await page.click('#motion-toggle');
    await page.click('#adventure-log summary');
    await page.click('#adventure-log button');
    if (before!==await storage()) throw Error('Demo changed live preferences');
    if (liveRequests.length) throw Error('Demo queried live services');
  } finally {
    page.off('request', track);
  }
  await page.click('#demo-exit');
  await page.waitForSelector('#demo-start');
  if (before!==await storage() || await page.locator('.task-button').count()) throw Error('Demo state survived exit');
  return 'Demo, response, resume and isolated exit passed';
}
