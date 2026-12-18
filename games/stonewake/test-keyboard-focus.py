#!/usr/bin/env python3
"""Run with: python3 games/stonewake/test-keyboard-focus.py

Requires Python Playwright and Chromium (set CHROMIUM_BINARY if needed).
Uses the real standalone page and real keyboard input, not a mocked DOM.
"""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright


PAGE = (Path(__file__).resolve().parent / "index.html").as_uri()
CASES = [(number, name, key) for number, name in [(2, "The Tide Pool"), (3, "The Longhouse")]
         for key in ("Enter", "Space")]


def main():
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_BINARY", "/usr/bin/chromium"),
            headless=True,
            args=["--no-sandbox"],
        )
        try:
            for number, name, key in CASES:
                page = browser.new_page()
                try:
                    page.goto(PAGE, wait_until="load")
                    page.get_by_role("button", name="Begin the first board").click()
                    selector = page.get_by_role("button", name=f"Board {number}: {name}")
                    selector.focus()
                    page.keyboard.press(key)
                    assert page.locator("#board-name").inner_text() == name, "board did not change"
                    active = page.evaluate("""() => {
                      const el = document.activeElement;
                      return {
                        tag: el && el.tagName,
                        label: el && el.getAttribute('aria-label'),
                        connected: Boolean(el && el.isConnected),
                        onBoardOrSelector: Boolean(el && el.tagName === 'BUTTON' &&
                          (el.closest('#board') || el.closest('#board-choices')))
                      };
                    }""")
                    if not active["connected"] or not active["onBoardOrSelector"]:
                        failures.append(
                            f"Board {number} ({name}), {key}: expected keyboard focus on a "
                            f"board hole or board selector; actual {active}."
                        )
                    else:
                        print(f"PASS Board {number} ({name}), {key}: focus remains on a game control.")
                except AssertionError as exc:
                    failures.append(f"Board {number} ({name}), {key}: {exc}")
                finally:
                    page.close()
        finally:
            browser.close()
    if failures:
        for failure in failures:
            print("FAIL " + failure, file=sys.stderr)
        return 1
    print("Stonewake keyboard-focus regression passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
