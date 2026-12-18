#!/usr/bin/env python3
"""Responsive label-fit regression for Deep Signal.

Run: python3 test-responsive-labels.py
Requires Python Playwright and Chromium (set CHROMIUM_BINARY if needed).
"""
from pathlib import Path
import os

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
PAGE = (ROOT / "games/deep-signal/index.html").as_uri()
VIEWPORTS = [
    (320, 844), (375, 844), (640, 844), (641, 375), (667, 375),
    (700, 375), (701, 375), (768, 375), (830, 375), (831, 375),
    (850, 375), (1024, 768), (1280, 800),
]


def main():
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_BINARY", "/usr/bin/chromium"),
            headless=True,
            args=["--no-sandbox"],
        )
        try:
            for width, height in VIEWPORTS:
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    device_scale_factor=1,
                    is_mobile=width <= 640,
                    has_touch=width <= 640,
                )
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                try:
                    page.goto(PAGE, wait_until="load")
                    result = page.evaluate("""() => {
                      const buttons = [...document.querySelectorAll('.signal-button')];
                      const labels = buttons.map(button => {
                        const label = button.querySelector('.signal-name');
                        const br = button.getBoundingClientRect();
                        const lr = label.getBoundingClientRect();
                        return {
                          text: label.textContent.trim(),
                          buttonWidth: br.width,
                          clientWidth: button.clientWidth,
                          scrollWidth: button.scrollWidth,
                          labelWidth: lr.width,
                          labelLeft: lr.left,
                          labelRight: lr.right,
                          buttonLeft: br.left,
                          buttonRight: br.right
                        };
                      });
                      return {
                        viewportWidth: innerWidth,
                        documentWidth: document.documentElement.scrollWidth,
                        buttonCount: buttons.length,
                        labels
                      };
                    }""")
                    if result["documentWidth"] > width:
                        failures.append(
                            f"{width}x{height}: page width {result['documentWidth']} exceeds viewport"
                        )
                    if result["buttonCount"] != 7:
                        failures.append(
                            f"{width}x{height}: expected 7 signal buttons, found {result['buttonCount']}"
                        )
                    for label in result["labels"]:
                        if (
                            label["scrollWidth"] > label["clientWidth"] + 0.5
                            or label["labelWidth"] > label["clientWidth"] + 0.5
                            or label["labelLeft"] < label["buttonLeft"] + 0.5
                            or label["labelRight"] > label["buttonRight"] - 0.5
                        ):
                            failures.append(
                                f"{width}x{height}: clipped {label['text']} label: {label}"
                            )
                    if errors:
                        failures.append(f"{width}x{height}: uncaught browser errors: {errors}")
                finally:
                    page.close()
                    context.close()
        finally:
            browser.close()
    if failures:
        for failure in failures:
            print("FAIL " + failure)
        raise SystemExit(1)
    print(
        f"PASS Deep Signal responsive labels: all 7 fit without page overflow at "
        f"{len(VIEWPORTS)} viewport widths (320–1280px)."
    )


if __name__ == "__main__":
    main()
