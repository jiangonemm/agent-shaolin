import asyncio, pathlib
from playwright.async_api import async_playwright
ROOT=pathlib.Path.home()/"workspace/hackathons/agent-shaolin"
async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path="/opt/meta-chromium/chrome", args=["--no-sandbox"])
        ctx=await browser.new_context(viewport={"width":1280,"height":720}, record_video_dir=str(ROOT/".audio-work/video"), record_video_size={"width":1280,"height":720})
        page=await ctx.new_page()
        await page.goto("http://127.0.0.1:8917/index.html")
        await page.wait_for_timeout(12000)          # hook 0-13
        await page.click("#start-trials") if await page.query_selector("#start-trials") else await page.evaluate("document.querySelector('#station-cleanse').scrollIntoView({behavior:'smooth'})")
        await page.wait_for_timeout(6000)
        await page.click("#run-cleanse")
        await page.wait_for_timeout(9000)
        await page.evaluate("document.querySelector('#cleanse-out').scrollIntoView({behavior:'smooth',block:'center'})")
        await page.wait_for_timeout(5000)
        btn=await page.query_selector("#cleanse-out button")
        if btn: await btn.click()
        await page.wait_for_timeout(6000)           # cleanse done ~38
        await page.evaluate("document.querySelector('#station-fight').scrollIntoView({behavior:'smooth'})")
        await page.wait_for_timeout(9000)
        await page.evaluate("document.querySelector('#run-fight').scrollIntoView({behavior:'smooth',block:'center'})")
        await page.wait_for_timeout(3000)
        await page.click("#run-fight")
        await page.wait_for_timeout(8000)           # fight done ~58
        await page.evaluate("document.querySelector('#station-plaque').scrollIntoView({behavior:'smooth'})")
        await page.wait_for_timeout(8000)
        await page.evaluate("document.querySelector('#run-plaque').scrollIntoView({behavior:'smooth',block:'center'})")
        await page.wait_for_timeout(3000)
        await page.click("#run-plaque")
        await page.wait_for_timeout(9000)           # plaque done ~78
        await page.evaluate("document.querySelector('#certificate').scrollIntoView({behavior:'smooth'})")
        await page.wait_for_timeout(10000)
        await page.goto("http://127.0.0.1:8917/caller/")
        await page.wait_for_timeout(4000)
        b=await page.query_selector("button")
        if b: await b.click()
        await page.wait_for_timeout(9000)
        await ctx.close(); await browser.close()
asyncio.run(main())
print("done")
