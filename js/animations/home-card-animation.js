/* ==========================================================================
   Homepage card module scroll animation
   Runs only for #home-card-module. Plays once; scrolling back up
   does not reverse it.
   ========================================================================== */
(function ($) {
    'use strict';

    $(function () {
        var $module = $('#home-card-module');
        if (!$module.length) {
            return;
        }

        var CARD_DELAY_FIRST = 0;    // State 1
        var CARD_DELAY_NEXT = 70;    // States 2 and 4
        var LINE_DELAY = 260;        // State 3

        var reducedMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Reduced motion or no IntersectionObserver: leave everything in its final state
        if (reducedMotion || !('IntersectionObserver' in window)) {
            return;
        }

        var $cards = $module.find('.h-card');
        var $lines = $module.find('.h-card-line');

        // State 0: hide cards and lines (only now that JS is running)
        // (transitions are switched off for this step so nothing fades out on load)
        $module.addClass('hcm-animate hcm-no-transition');
        $module[0].offsetHeight; // force reflow
        $module.removeClass('hcm-no-transition');

        // Keeps cards in order: a card never starts before the one above it
        var lastCardStart = 0;

        function revealCard($card) {
            if ($card.data('hcmQueued')) {
                return;
            }
            $card.data('hcmQueued', true);

            var index = $cards.index($card);
            var delay = index === 0 ? CARD_DELAY_FIRST : CARD_DELAY_NEXT;

            // Reveal any card above that has not been triggered yet (e.g. fast scroll)
            if (index > 0) {
                revealCard($cards.eq(index - 1));
            }

            var now = Date.now();
            var start = Math.max(now + delay, lastCardStart + CARD_DELAY_NEXT);
            lastCardStart = start;
            $card.data('hcmStart', start);

            setTimeout(function () {
                $card.addClass('is-visible');
            }, start - now);
        }

        function drawLine($line) {
            if ($line.data('hcmQueued')) {
                return;
            }
            $line.data('hcmQueued', true);

            var $card = $line.closest('.h-card');
            revealCard($card);

            // Draw 260ms after it scrolls into view, and never before its card has started
            var now = Date.now();
            var start = Math.max(now, $card.data('hcmStart')) + LINE_DELAY;

            setTimeout(function () {
                $line.addClass('is-drawn');
            }, start - now);
        }

        var observer = new IntersectionObserver(function (entries) {
            $.each(entries, function (i, entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                var $el = $(entry.target);

                if ($el.hasClass('h-card')) {
                    revealCard($el);
                } else {
                    drawLine($el);
                }

                // Play once only
                observer.unobserve(entry.target);
            });
        }, {
            root: null,
            rootMargin: '0px 0px -10% 0px',
            threshold: 0
        });

        $cards.each(function () {
            observer.observe(this);
        });
        $lines.each(function () {
            observer.observe(this);
        });
    });
})(jQuery);
