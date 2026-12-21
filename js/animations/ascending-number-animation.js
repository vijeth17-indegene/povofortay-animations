/* ==========================================================================
   Ascending number animation
   Runs only for #ascending-number-module. Each row plays once when it
   scrolls into view; scrolling back up does not reverse it.
     State 0: counters show their start number, copy hidden 20px low
     State 1: copy fades in + moves up (CSS, delay 90ms, 600ms)
     State 2: counters climb to the end number (delay 150ms, 2080ms,
              quadratic ease-out)
   Reduced motion: final numbers and copy straight away.
   ========================================================================== */
(function ($) {
    'use strict';

    $(function () {
        var $module = $('#ascending-number-module');
        if (!$module.length) {
            return;
        }

        var COUNT_DELAY = 150;     // ms
        var COUNT_DURATION = 2080; // ms

        var reduceMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var $rows = $module.find('.asc-row');

        // Reduced motion (or no observer support): leave the final state as is
        if (reduceMotion || !('IntersectionObserver' in window)) {
            $rows.addClass('is-in');
            return;
        }

        function easeOutQuad(t) {
            return t * (2 - t);
        }

        // State 0
        $module.find('.asc-count').each(function () {
            var $count = $(this);
            $count.text(parseInt($count.attr('data-start'), 10) || 0);
        });
        $module.addClass('asc-animate');

        function countUp($count) {
            var from = parseInt($count.attr('data-start'), 10) || 0;
            var to = parseInt($count.attr('data-end'), 10) || 0;
            var startTime = null;

            function step(now) {
                if (startTime === null) {
                    startTime = now;
                }
                var t = Math.min((now - startTime) / COUNT_DURATION, 1);
                $count.text(Math.round(from + (to - from) * easeOutQuad(t)));
                if (t < 1) {
                    window.requestAnimationFrame(step);
                }
            }

            window.requestAnimationFrame(step);
        }

        function play(row) {
            var $row = $(row);
            if ($row.hasClass('is-in')) {
                return;
            }
            $row.addClass('is-in');                       // State 1 (CSS)
            window.setTimeout(function () {                // State 2
                $row.find('.asc-count').each(function () {
                    countUp($(this));
                });
            }, COUNT_DELAY);
        }

        var observer = new IntersectionObserver(function (entries) {
            $.each(entries, function (i, entry) {
                if (entry.isIntersecting) {
                    play(entry.target);
                    observer.unobserve(entry.target);    // play once
                }
            });
        }, {
            rootMargin: '0px 0px -20% 0px',   // start a little after it enters
            threshold: 0
        });

        $rows.each(function () {
            observer.observe(this);
        });
    });
})(jQuery);
