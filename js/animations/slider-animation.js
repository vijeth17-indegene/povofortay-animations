/* ==========================================================================
   Slider module: before/after reveal
   Runs only for #povofortay-slider.

   State 0  Slider on the left of the image, "before" image showing.
   State 1  Click the slider (or the image): it moves across with translateX,
            revealing the "after" image with a clipping mask.
            Delay 0ms, duration 800ms, ease-in-out.
   State 2  Slider on the right, "after" image showing. Clicking again
            reverses the animation.
   Reduced motion: clicking switches state immediately, with no animation.
   ========================================================================== */
(function ($) {
    'use strict';

    $(function () {
        var $module = $('#povofortay-slider');
        if (!$module.length) {
            return;
        }

        var DURATION = 800; // ms

        var $slider = $module.find('.pfs-slider');
        var $stage = $module.find('.pfs-stage');
        var $after = $module.find('.pfs-after');
        var $afterImg = $after.find('.pfs-img');
        var $handle = $module.find('.pfs-handle');

        var reducedMotionQuery = window.matchMedia ?
            window.matchMedia('(prefers-reduced-motion: reduce)') : null;

        var progress = 0;     // 0 = before, 1 = after (eased value applied to the DOM)
        var linear = 0;       // un-eased timeline position, used when reversing mid-way
        var target = 0;
        var rafId = null;

        // CSS ease-in-out: cubic-bezier(0.42, 0, 0.58, 1)
        function easeInOut(t) {
            var x1 = 0.42, x2 = 0.58;
            // Solve bezier x(u) = t for u with Newton-Raphson, then return y(u)
            var u = t;
            for (var i = 0; i < 8; i++) {
                var x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t;
                var dx = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
                if (Math.abs(x) < 1e-5 || dx === 0) {
                    break;
                }
                u -= x / dx;
            }
            u = Math.min(1, Math.max(0, u));
            return 3 * (1 - u) * u * u + u * u * u; // y1 = 0, y2 = 1
        }

        function cssNumber(name) {
            return parseFloat(getComputedStyle($module[0]).getPropertyValue(name)) || 0;
        }

        // Sizes are read once (and again on resize), never during the animation
        var width = 0;
        var offset = 0;

        function measure() {
            width = $stage[0].getBoundingClientRect().width;
            offset = cssNumber('--pfs-gap') + cssNumber('--pfs-line-width') / 2;
        }

        // Place the line and the mask for the current progress (0..1)
        function render() {
            // Line travels from just left of the image to just right of it
            var x = -offset + progress * (width + offset * 2);

            // Everything left of the line shows the "after" image
            var revealed = Math.min(width, Math.max(0, x));
            var hidden = width - revealed;

            $handle[0].style.transform = 'translateX(' + x + 'px)';
            $after[0].style.transform = 'translateX(' + (-hidden) + 'px)';
            $afterImg[0].style.transform = 'translateX(' + hidden + 'px)';
        }

        // Decode the "after" image up front, so the first click does not
        // pause while the browser decodes it
        $after.find('img').each(function () {
            if (this.decode) {
                this.decode().catch(function () {});
            }
        });

        // Arrow direction: flips once the slider reaches its end position
        function setArrow(isAfter) {
            $slider.toggleClass('is-after', isAfter);
        }

        function setState(isAfter) {
            $handle.attr({
                'aria-pressed': isAfter ? 'true' : 'false',
                'aria-label': isAfter ? 'Show the before image' : 'Show how POVOFORTAY works'
            });
        }

        function animateTo(to) {
            target = to;
            setState(to === 1);

            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }

            // Reduced motion: jump straight to the end state
            if (reducedMotionQuery && reducedMotionQuery.matches) {
                progress = linear = to;
                render();
                setArrow(to === 1);
                return;
            }

            var from = linear;
            // A reverse mid-way only plays back the distance already travelled
            var duration = DURATION * Math.abs(to - from);
            var startTime = null;

            function step(now) {
                if (startTime === null) {
                    startTime = now;
                }
                var t = duration ? Math.min(1, (now - startTime) / duration) : 1;
                linear = from + (to - from) * t;
                progress = easeInOut(linear);
                render();

                if (t < 1) {
                    rafId = requestAnimationFrame(step);
                } else {
                    rafId = null;
                    setArrow(to === 1);
                }
            }

            rafId = requestAnimationFrame(step);
        }

        function toggle() {
            animateTo(target === 1 ? 0 : 1);
        }

        $handle.on('click', toggle);
        $stage.on('click', toggle);

        // Keep the line and mask in place when the layout changes size
        $(window).on('resize', function () {
            measure();
            if (!rafId) {
                render();
            }
        });

        measure();
        render();
    });
})(jQuery);
