from pathlib import Path
from playwright.sync_api import sync_playwright


PAGE_URL = Path(__file__).with_name("index.html").resolve().as_uri()
VIEWPORTS = ((320, 568), (360, 640), (375, 812), (390, 844), (667, 375))


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        headless=True,
        executable_path="/usr/bin/chromium",
        args=["--no-sandbox"],
    )
    for width, height in VIEWPORTS:
        page = browser.new_page(
            viewport={"width": width, "height": height},
            is_mobile=True,
            has_touch=True,
        )
        page.goto(PAGE_URL, wait_until="load")
        result = page.evaluate(
            """() => {
              const panel = document.querySelector('.overlay-panel');
              const overlay = document.querySelector('.overlay');
              const button = panel.querySelector('.primary-button');
              const hint = panel.querySelector('.overlay-hint');
              const p = panel.getBoundingClientRect();
              const o = overlay.getBoundingClientRect();
              const b = button.getBoundingClientRect();
              const h = hint.getBoundingClientRect();
              return {
                panelTop: p.top,
                panelBottom: p.bottom,
                overlayTop: o.top,
                overlayBottom: o.bottom,
                hintTop: h.top,
                hintBottom: h.bottom,
                hintScrollHeight: hint.scrollHeight,
                hintClientHeight: hint.clientHeight,
                buttonHeight: b.height,
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: innerWidth,
              };
            }"""
        )
        assert result["panelTop"] >= result["overlayTop"] - 1, (width, result)
        assert result["panelBottom"] <= result["overlayBottom"] + 1, (width, result)
        assert result["hintTop"] >= result["panelTop"] - 1, (width, result)
        assert result["hintBottom"] <= result["panelBottom"] + 1, (width, result)
        assert result["hintScrollHeight"] <= result["hintClientHeight"] + 1, (width, result)
        assert result["buttonHeight"] >= 44, (width, result)
        assert result["documentWidth"] <= result["viewportWidth"], (width, result)
        print(f"PASS Rift Runner overlay {width}x{height}: {result}")
        page.close()
    browser.close()
