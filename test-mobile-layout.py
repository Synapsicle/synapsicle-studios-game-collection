#!/usr/bin/env python3
"""Mobile layout/touch regression. Requires Python Playwright and Chromium.
Run: python3 test-mobile-layout.py
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
VIEWPORTS = [(320, 568), (390, 844), (844, 390), (667, 375)]


def check_all_game_layouts(browser):
    game_pages = sorted((ROOT / 'games').glob('*/index.html'))
    assert len(game_pages) == 15, f'expected 15 game pages, found {len(game_pages)}'
    errors_found = []
    for game_page in game_pages:
        game = game_page.parent.name
        for width, height in VIEWPORTS:
            context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1, is_mobile=True, has_touch=True)
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(game_page.as_uri(), wait_until='load')
            measured = page.evaluate('''() => {
              const link = document.querySelector('.collection-return a');
              const rect = link?.getBoundingClientRect();
              return {
                width: innerWidth,
                rootScrollWidth: document.documentElement.scrollWidth,
                bodyScrollWidth: document.body.scrollWidth,
                backLink: link ? {left: rect.left, right: rect.right, text: link.textContent.trim()} : null
              };
            }''')
            if measured['rootScrollWidth'] > width or measured['bodyScrollWidth'] > width:
                errors_found.append(f'{game} {width}x{height}: horizontal overflow {measured}')
            link = measured['backLink']
            if not link or link['left'] < 0 or link['right'] > width:
                errors_found.append(f'{game} {width}x{height}: return link missing or clipped {link}')
            if errors:
                errors_found.append(f'{game} {width}x{height}: uncaught browser errors {errors}')
            page.close()
            context.close()
    assert not errors_found, '\n'.join(errors_found)
    print(f'PASS mobile layout: 15 games × {len(VIEWPORTS)} touch viewports, no overflow/errors, return links visible')


def check_pocket_observatory(browser):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/pocket-observatory/index.html').as_uri(), wait_until='load')
    sizes = page.locator('.star-hit-area').evaluate_all('nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return {width:r.width,height:r.height}; })')
    assert len(sizes) == 8 and all(size['width'] >= 43.9 and size['height'] >= 43.9 for size in sizes), f'star hit targets must measure at least 44 CSS px within 0.1px subpixel rounding: {sizes}'
    aster = page.locator('.star-node[data-star="Aster"]')
    aster.focus()
    page.keyboard.press('Enter')
    assert page.locator('#progress-count').inner_text().strip() == '1 / 8'
    assert page.evaluate('document.activeElement.dataset.star') == 'Aster', 'keyboard activation must retain focus on the selected star'
    assert not errors, f'uncaught Pocket Observatory browser errors: {errors}'
    context.close()

    context = browser.new_context(viewport={'width': 320, 'height': 568}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/pocket-observatory/index.html').as_uri(), wait_until='load')
    points = page.evaluate('''() => {
      const matrix = document.querySelector('#star-map').getScreenCTM();
      return ['Aster','Boreal'].map(name => {
        const group = document.querySelector(`.star-node[data-star="${name}"]`);
        const circle = group.querySelector('.star-hit-area');
        const point = new DOMPoint(Number(circle.getAttribute('cx')), Number(circle.getAttribute('cy'))).matrixTransform(matrix);
        return {x:point.x,y:point.y,radius:circle.getBoundingClientRect().width / 2};
      });
    }''')
    aster_point, boreal_point = points
    dx, dy = boreal_point['x'] - aster_point['x'], boreal_point['y'] - aster_point['y']
    overlap_tap = (aster_point['x'] + dx * 0.49, aster_point['y'] + dy * 0.49)
    distance_to_aster = ((overlap_tap[0] - aster_point['x']) ** 2 + (overlap_tap[1] - aster_point['y']) ** 2) ** 0.5
    distance_to_boreal = ((overlap_tap[0] - boreal_point['x']) ** 2 + (overlap_tap[1] - boreal_point['y']) ** 2) ** 0.5
    assert distance_to_aster < distance_to_boreal and distance_to_boreal <= boreal_point['radius'], f'expected a 320px overlap point nearer Aster but inside both targets: {points}'
    page.touchscreen.tap(*overlap_tap)
    assert page.locator('#progress-count').inner_text().strip() == '1 / 8', 'overlap tap must resolve to the nearest star, not the later-painted star'
    assert not errors, f'uncaught Pocket Observatory browser errors: {errors}'
    context.close()
    print('PASS Pocket Observatory: 44px mobile star targets, nearest-star overlap tap, keyboard focus retained')


def check_moonwell_keyboard_focus(browser):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/moonwell-garden/index.html').as_uri(), wait_until='load')
    flower = page.locator('#action-content [data-flower="mooncup"]')
    flower.focus()
    page.keyboard.press('Enter')
    assert page.evaluate("document.activeElement.isConnected && document.activeElement.getAttribute('data-flower') === 'mooncup'"), 'flower redraw must restore focus to the selected flower'
    plot = page.locator('#garden-grid [data-plot="0"]')
    plot.focus()
    page.keyboard.press('Enter')
    assert page.evaluate("document.activeElement.isConnected && document.activeElement.getAttribute('data-plot') === '0' && document.activeElement.getAttribute('aria-pressed') === 'true'"), 'plot redraw must restore focus to the selected plot'
    assert page.locator('#end-day-button').is_enabled(), 'selecting the flower and plot should ready the action'
    assert not errors, f'uncaught Moonwell browser errors: {errors}'
    context.close()
    print('PASS Moonwell Garden: real keyboard activation restores focus after flower and plot redraws')


def tap(page, selector, minimum=44):
    locator = page.locator(selector)
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    assert box and box['width'] >= minimum and box['height'] >= minimum, f'{selector} is missing or undersized: {box}'
    page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    return box


def check_rift_runner_keyboard(browser):
    context = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/rift-runner/index.html').as_uri(), wait_until='load')
    ready_label = page.locator('#run-label').inner_text().strip()
    page.keyboard.press('Escape')
    assert page.locator('#run-label').inner_text().strip() == ready_label, 'Escape must not start the run from ready'
    assert page.locator('#main-action').inner_text().strip().startswith('START RUN'), 'Escape on ready must leave the start overlay in place'
    page.keyboard.press('Space')
    page.wait_for_function("document.querySelector('#run-label').textContent.includes('ACTIVE')")
    page.keyboard.press('Escape')
    page.wait_for_function("document.querySelector('#run-label').textContent === 'RUN PAUSED'")
    page.keyboard.press('Space')
    page.wait_for_function("document.querySelector('#run-label').textContent.includes('ACTIVE')")
    assert not errors, f'uncaught Rift Runner keyboard errors: {errors}'
    context.close()
    print('PASS Rift Runner keyboard: Escape leaves ready screen unchanged; Space starts, Escape pauses, and Space resumes')


def check_rift_runner_portrait(browser):
    context = browser.new_context(viewport={'width': 320, 'height': 568}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.add_init_script('''(() => {
      const original = CanvasRenderingContext2D.prototype.translate;
      CanvasRenderingContext2D.prototype.translate = function(x, y) {
        if (this.canvas && this.canvas.id === 'game-canvas' && Math.abs(y - 501) < 3.5 && x > 300 && x < 650) window.__lastPlayerX = x;
        return original.call(this, x, y);
      };
    })();''')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/rift-runner/index.html').as_uri(), wait_until='load')
    start = page.locator('#main-action').bounding_box()
    assert start and start['height'] >= 44
    tap(page, '#main-action')
    page.wait_for_function("document.querySelector('#run-label').textContent.includes('ACTIVE') && window.__lastPlayerX === 480")
    initial_x = page.evaluate('window.__lastPlayerX')
    tap(page, '#right-control', minimum=56)
    page.wait_for_function('window.__lastPlayerX > 610')
    moved_x = page.evaluate('window.__lastPlayerX')
    assert moved_x > initial_x + 100, f'right touch input did not move the player: {initial_x} → {moved_x}'
    tap(page, '#pause-control')
    assert page.locator('#run-label').inner_text().strip() == 'RUN PAUSED'
    time_before = page.locator('#time-left').inner_text().strip()
    player_before = page.evaluate('window.__lastPlayerX')
    page.wait_for_timeout(650)
    assert page.locator('#time-left').inner_text().strip() == time_before, 'timer advanced while paused'
    assert abs(page.evaluate('window.__lastPlayerX') - player_before) < 0.01, 'player moved while paused'
    tap(page, '#pause-control')
    assert page.locator('#run-label').inner_text().strip() == 'RIFT STABILITY: ACTIVE'
    page.wait_for_function('document.querySelector("#time-left").textContent !== ' + repr(time_before), timeout=2500)
    assert not errors, f'uncaught browser errors: {errors}'
    context.close()
    print(f'PASS Rift Runner portrait touch: Start 44px, lane movement {initial_x:.1f}→{moved_x:.1f}, pause freeze and resume')


def check_rift_runner_short_landscape(browser):
    context = browser.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'games/rift-runner/index.html').as_uri(), wait_until='load')
    start = page.locator('#main-action').bounding_box()
    pause = page.locator('#pause-control').bounding_box()
    for name, box in [('Start', start), ('Pause', pause)]:
        assert box and box['height'] >= 44 and box['y'] >= 0 and box['y'] + box['height'] <= 390, f'{name} not fully visible at 844x390: {box}'
    for selector in ('#left-control', '#right-control'):
        box = page.locator(selector).bounding_box()
        assert box and box['height'] >= 56, f'{selector} lane target is under 56px: {box}'
    tap(page, '#main-action')
    page.wait_for_function("document.querySelector('#run-label').textContent.includes('ACTIVE')")
    tap(page, '#pause-control')
    page.wait_for_function("document.querySelector('#run-label').textContent === 'RUN PAUSED'")
    tap(page, '#pause-control')
    page.wait_for_function("document.querySelector('#run-label').textContent.includes('ACTIVE')")
    assert not errors, f'uncaught browser errors: {errors}'
    context.close()
    print(f'PASS Rift Runner 844x390 touch: Start {start["height"]:.0f}px, Pause {pause["height"]:.0f}px, lanes ≥56px, start/pause/resume')


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_BINARY', '/usr/bin/chromium'), headless=True, args=['--no-sandbox'])
        try:
            check_all_game_layouts(browser)
            check_pocket_observatory(browser)
            check_moonwell_keyboard_focus(browser)
            check_rift_runner_keyboard(browser)
            check_rift_runner_portrait(browser)
            check_rift_runner_short_landscape(browser)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
