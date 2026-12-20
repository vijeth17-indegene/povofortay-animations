/* ==========================================================================
   Drawn line animation
   Runs only for #drawline-animation. The line is built from the callout
   box to the pill on every resize, so it points at the pill on every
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
        var $svg = $line.find('svg');
        var $path = $line.find('path');

        var LINE_DELAY = 926.25;   // State 2 starts after this (ms)
        var PAD = 4;               // room around the line for the stroke width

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

        function cubicPoint(p0, p1, p2, p3, t) {
            var u = 1 - t;
            return {
                x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
                y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
            };
        }

        function buildLine() {
            var isMobile = mobileMq.matches;
            $module.toggleClass('dla-vertical', isMobile);

            // Box position without the animation's translateY
            var box = $box[0];
            var bx = box.offsetLeft;
            var by = box.offsetTop;
            var bw = box.offsetWidth;
            var bh = box.offsetHeight;

            var pill = isMobile ? PILL.mobile : PILL.desktop;
            var end = imagePointToSection(pill.x, pill.y);
            var start, c1, c2, d;

            if (isMobile) {
                // From the bottom of the box, bowing right, down to the pill
                start = { x: bx + bw / 2, y: by + bh };
                d = Math.abs(end.y - start.y);
                c1 = { x: start.x + d * 0.18, y: start.y + d * 0.35 };
                c2 = { x: end.x + d * 0.1, y: end.y - d * 0.35 };
            } else {
                // From the right side of the box, dipping down, across to the pill
                start = { x: bx + bw, y: by + bh / 2 };
                d = Math.abs(end.x - start.x);
                c1 = { x: start.x + d * 0.4, y: start.y + d * 0.15 };
                c2 = { x: end.x - d * 0.3, y: end.y + d * 0.04 };
            }

            // Exact box around the curve, so the clip-path reveal covers only the line
            var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (var i = 0; i <= 40; i++) {
                var p = cubicPoint(start, c1, c2, end, i / 40);
                minX = Math.min(minX, p.x);
                minY = Math.min(minY, p.y);
                maxX = Math.max(maxX, p.x);
                maxY = Math.max(maxY, p.y);
            }
            minX -= PAD;
            minY -= PAD;
            maxX += PAD;
            maxY += PAD;

            var w = Math.max(1, maxX - minX);
            var h = Math.max(1, maxY - minY);

            function local(pt) {
                return (pt.x - minX).toFixed(2) + ' ' + (pt.y - minY).toFixed(2);
            }

            $line.css({ left: minX, top: minY, width: w, height: h });
            $svg.attr({
                width: w.toFixed(2),
                height: h.toFixed(2),
                viewBox: '0 0 ' + w.toFixed(2) + ' ' + h.toFixed(2)
            });
            $path.attr('d', 'M' + local(start) + ' C' + local(c1) + ' ' + local(c2) + ' ' + local(end));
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
