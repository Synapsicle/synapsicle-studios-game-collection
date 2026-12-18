#!/usr/bin/env python3
"""Real-browser restart-control size and reset regression.

Run: python3 games/clockwork-duel/test-restart-ui.py
Requires Python Playwright and Chromium (set CHROMIUM_BINARY if needed).
"""
from pathlib import Path
import os

from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).resolve().parent / "index.html").as_uri()
VIEWPORTS = [(320, 568), (390, 844), (667, 375)]


def read_game_state(page):
    return page.evaluate("""() => ({
      bout: document.querySelector('#bout-counter').innerText.replace(/\\s+/g, ' ').trim(),
      player: document.querySelector('#player-hp-text').innerText.trim(),
      enemy: document.querySelector('#enemy-hp-text').innerText.trim(),
      focus: document.querySelector('#focus-value').innerText.trim(),
      round: document.querySelector('#round-indicator').innerText.trim()
    })""")


def assert_initial_state(page, context):
    state = read_game_state(page)
    assert '1' in state['bout'] and '/ 5' in state['bout'], f"{context}: wrong bout after restart: {state}"
    assert state['player'] == '42 / 42', f"{context}: player hull did not reset: {state}"
    assert state['enemy'] == '24 / 24', f"{context}: first opponent did not reset: {state}"
    assert state['focus'] == '0', f"{context}: focus did not reset: {state}"
    assert state['round'] == 'ROUND 1', f"{context}: round did not reset: {state}"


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
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    device_scale_factor=1,
                    is_mobile=True,
                    has_touch=True,
                )
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                try:
                    page.goto(PAGE, wait_until="load")
                    footer = page.locator('#footer-restart').bounding_box()
                    assert footer and abs(footer['height'] - 44) < 0.01, (
                        f"{width}x{height}: footer restart should be exactly 44px tall, got {footer}"
                    )
                    assert footer['width'] >= 44, f"{width}x{height}: footer restart is narrower than 44px: {footer}"
                    assert_initial_state(page, f"{width}x{height} initial")

                    page.locator('.action-card[data-action="strike"]').click()
                    page.locator('#footer-restart').click()
                    assert_initial_state(page, f"{width}x{height} footer restart")

                    # Reveal the conditionally rendered end-panel control for its target and handler regression.
                    page.locator('#end-panel').evaluate("element => { element.hidden = false; }")
                    play_again = page.locator('#restart-button').bounding_box()
                    assert play_again and abs(play_again['height'] - 44) < 0.01, (
                        f"{width}x{height}: Play again should be exactly 44px tall, got {play_again}"
                    )
                    assert play_again['width'] >= 44, f"{width}x{height}: Play again is narrower than 44px: {play_again}"
                    page.locator('#restart-button').click()
                    assert_initial_state(page, f"{width}x{height} Play again")
                    if errors:
                        failures.append(f"{width}x{height}: uncaught browser errors: {errors}")
                    print(
                        f"PASS Clockwork Duel {width}x{height}: footer and Play again targets are 44px tall; "
                        "both reset to bout 1 with full hull."
                    )
                except AssertionError as error:
                    failures.append(str(error))
                finally:
                    page.close()
        finally:
            browser.close()
    if failures:
        for failure in failures:
            print("FAIL " + failure)
        raise SystemExit(1)
    print("Clockwork Duel restart UI regression passed at all three viewports.")


if __name__ == "__main__":
    main()
