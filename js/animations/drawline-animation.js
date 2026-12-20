/* ==========================================================================
   Drawn line animation
   Runs only for #drawline-animation. The line is built from the callout
   box to the pill on every resize (Figma SVG, scaled), so it points at the pill on every
   screen size. Plays once; scrolling back up does not reverse it.
   ========================================================================== */
(function ($) {
    'use strict';

    $(function () {
        var $module = $('#drawline-animation');
        if (!$module.length) {
            return;
        }

        var module = $module[0];
        var $img = $module.find('.drawline-media img');
        var $box = $module.find('.drawline-callout');
        var $line = $module.find('.drawline-line');

        var LINE_DELAY = 926.25;   // State 2 starts after this (ms)

        var mobileMq = window.matchMedia('(max-width: 767.98px)');

        function parsePoint(value, fallback) {
            var parts = String(value || '').split(',');
            var x = parseFloat(parts[0]);
            var y = parseFloat(parts[1]);
            return isNaN(x) || isNaN(y) ? fallback : { x: x, y: y };
        }

        var PILL = {
            desktop: parsePoint($module.attr('data-pill-desktop'), { x: 0.663, y: 0.458 }),
            mobile: parsePoint($module.attr('data-pill-mobile'), { x: 0.453, y: 0.628 })
        };

        // Where a point of the image (0-1 fractions) lands inside the section,
        // taking object-fit: cover cropping into account
        function imagePointToSection(fx, fy) {
            var img = $img[0];
            var W = module.clientWidth;
            var H = module.clientHeight;
            var nw = img.naturalWidth || W;
            var nh = img.naturalHeight || H;

            var scale = Math.max(W / nw, H / nh);
            var rw = nw * scale;
            var rh = nh * scale;

            var pos = (window.getComputedStyle(img).objectPosition || '50% 50%').split(' ');
            var px = parseFloat(pos[0]);
            var py = parseFloat(pos[1]);
            px = isNaN(px) ? 0.5 : px / 100;
            py = isNaN(py) ? 0.5 : py / 100;

            return {
                x: (W - rw) * px + fx * rw,
                y: (H - rh) * py + fy * rh
            };
        }

        // Figma SVGs: viewBox size, and where the line starts (box) and ends (pill)
        var SVG = {
            desktop: { w: 395, h: 43,  start: { x: 1.5, y: 1.5 },     end: { x: 393.5, y: 21.2529 } },
            mobile:  { w: 32,  h: 173, start: { x: 17.5545, y: 1.5 }, end: { x: 1.5, y: 171.278 } }
        };

        function buildLine() {
            var isMobile = mobileMq.matches;
            $module.toggleClass('dla-vertical', isMobile);

            // Box position without the animation's translateY
            var box = $box[0];
            var bx = box.offsetLeft;
            var by = box.offsetTop;
            var bw = box.offsetWidth;
            var bh = box.offsetHeight;

            var svg = isMobile ? SVG.mobile : SVG.desktop;
            var pill = imagePointToSection.apply(null, isMobile ?
                [PILL.mobile.x, PILL.mobile.y] : [PILL.desktop.x, PILL.desktop.y]);

            // Scale the SVG evenly (keeps the Figma curve shape) so that it spans
            // from the box to the pill: horizontally on desktop, vertically on mobile
            var scale = isMobile ?
                (pill.y - (by + bh)) / (svg.end.y - svg.start.y) :
                (pill.x - (bx + bw)) / (svg.end.x - svg.start.x);
            scale = Math.max(scale, 0.05);

            // Pin the line's end on the pill
            var w = svg.w * scale;
            var h = svg.h * scale;
            $line.css({
                left: pill.x - svg.end.x * scale,
                top: pill.y - svg.end.y * scale,
                width: w,
                height: h
            });
        }

        // Rebuild on resize (no re-animation, just new geometry)
        var resizeTimer;
        $(window).on('resize.drawlineAnimation orientationchange.drawlineAnimation', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(buildLine, 100);
        });

        // Also catch size changes that are not window resizes (fonts, parent layout)
        if ('ResizeObserver' in window) {
            new ResizeObserver(function () {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(buildLine, 100);
            }).observe(module);
        }

        // The <picture> swaps image at the breakpoint: rebuild once it has loaded
        $img.on('load.drawlineAnimation', buildLine);

        // Text wrapping can change the box height once web fonts arrive
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(buildLine);
        }

        buildLine();

        var reducedMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Reduced motion or no IntersectionObserver: leave everything in its final state
        if (reducedMotion || !('IntersectionObserver' in window)) {
            return;
        }

        // State 0: hide box, text and line (transitions off so nothing fades out on load)
        $module.addClass('dla-animate dla-no-transition');
        module.offsetHeight; // force reflow
        $module.removeClass('dla-no-transition');

        var observer = new IntersectionObserver(function (entries) {
            $.each(entries, function (i, entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                observer.disconnect();

                // State 1: copy & card fade in (no delay)
                $module.addClass('is-visible');

                // State 2: line draw
                setTimeout(function () {
                    buildLine();
                    $module.addClass('is-drawn');
                }, LINE_DELAY);
            });
        }, { threshold: 0.3 });

        observer.observe(module);
    });
})(jQuery);
