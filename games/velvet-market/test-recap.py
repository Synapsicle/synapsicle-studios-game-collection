#!/usr/bin/env python3
"""Real-browser regression for Velvet Market's recap/day synchronization.

Run: python3 games/velvet-market/test-recap.py
Requires Python Playwright and Chromium (set CHROMIUM_BINARY if needed).
"""
from pathlib import Path
import os

from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).resolve().parent / "index.html").as_uri()


def read_status(page):
    return page.evaluate("""() => ({
      day: document.querySelector('#day-label').innerText.trim(),
      seal: document.querySelector('#day-seal').innerText.trim(),
      progress: document.querySelector('#progress-stat').innerText.trim(),
      recapVisible: !document.querySelector('#daily-recap').hidden,
      checkedProducts: document.querySelectorAll('input[type=radio][name=product]:checked').length,
      productCount: document.querySelectorAll('input[type=radio][name=product]').length,
      checkedPrices: document.querySelectorAll('input[type=radio][name=priceBand]:checked').length,
      priceCount: document.querySelectorAll('input[type=radio][name=priceBand]').length
    })""")


def main():
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_BINARY", "/usr/bin/chromium"),
            headless=True,
            args=["--no-sandbox"],
        )
        try:
            page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(PAGE, wait_until="load")
            initial = read_status(page)
            assert initial["day"] == "MARKET DAY 1 OF 6" and initial["seal"] == "01" and initial["progress"] == "1 / 6", initial

            for completed_day in range(1, 7):
                before_trade = read_status(page)
                assert before_trade["checkedProducts"] == 1 and before_trade["checkedPrices"] == 1, (
                    f"Day {completed_day}: product and price radios should each have one preselected option: {before_trade}"
                )
                assert before_trade["productCount"] > 0 and before_trade["priceCount"] > 0, before_trade
                page.locator("#open-stall").click()
                after_trade = read_status(page)
                next_index = min(completed_day + 1, 6)
                expected_day = "MARKET WEEK COMPLETE" if completed_day == 6 else f"MARKET DAY {next_index} OF 6"
                expected_progress = f"{next_index} / 6"
                expected_seal = f"{next_index:02d}"
                assert after_trade["day"] == expected_day, f"after day {completed_day} trade: stale day label: {after_trade}"
                assert after_trade["seal"] == expected_seal, f"after day {completed_day} trade: stale day seal: {after_trade}"
                assert after_trade["progress"] == expected_progress, f"after day {completed_day} trade: progress mismatch: {after_trade}"
                assert after_trade["recapVisible"], f"day {completed_day} recap should be visible"
                if completed_day < 6:
                    page.locator("#next-day").click()
                    next_customer = read_status(page)
                    assert next_customer["checkedProducts"] == 1 and next_customer["checkedPrices"] == 1, (
                        f"day {completed_day + 1}: current UI should preselect product and price radios: {next_customer}"
                    )

            assert not errors, f"uncaught browser errors: {errors}"
            print(
                "PASS Velvet Market: recap day/seal follow ledger through all six trades; "
                "current radio UI always preselects product and price, so empty submission is not reachable."
            )
        finally:
            browser.close()


if __name__ == "__main__":
    main()
