/* ==========================================================================
   Copay terms modal: custom scroll bar
   Runs only for #copay-terms-modal. Opening and closing is handled by
   Bootstrap; wheel, swipe and keyboard scrolling stay native. This script
   keeps the bar in sync and adds dragging and track clicks.
   ========================================================================== */
(function ($) {
    'use strict';

    $(function () {
        var $modal = $('#copay-terms-modal');
        if (!$modal.length) {
            return;
        }

        var $scroll = $modal.find('.ctm-scroll');
        var $track = $modal.find('.ctm-track');
        var $thumb = $modal.find('.ctm-thumb');
        var scroll = $scroll[0];
        var track = $track[0];

        var dragOffset = null;   // where on the thumb it was grabbed; null = not dragging
        var resetOnOpen = false;

        function maxScroll() {
            return scroll.scrollHeight - scroll.clientHeight;
        }

        function maxThumb() {
            return track.clientHeight - $thumb[0].offsetHeight;
        }

        // Move the thumb to match the content
        function update() {
            if (!scroll.clientHeight) {
                return; // modal is closed
            }
            if (resetOnOpen) {
                resetOnOpen = false;
                scroll.scrollTop = 0;
            }

            var max = maxScroll();
            $track.toggleClass('is-hidden', max <= 1);

            // Clamped because iOS reports values past both ends while bouncing
            var progress = max > 0 ? Math.min(1, Math.max(0, scroll.scrollTop / max)) : 0;
            $thumb.css('transform', 'translateY(' + progress * maxThumb() + 'px)');
        }

        // Move the content so the top of the thumb sits under the pointer
        function scrollToPointer(clientY) {
            var y = clientY - track.getBoundingClientRect().top - dragOffset;
            scroll.scrollTop = y / maxThumb() * maxScroll();
        }

        $scroll.on('scroll', update);

        // Drag the thumb, or press anywhere on the track to jump there
        $track.on('pointerdown', function (e) {
            var event = e.originalEvent;
            if (!event.isPrimary || event.button !== 0) {
                return;
            }
            e.preventDefault(); // no text selection while dragging

            var thumb = $thumb[0].getBoundingClientRect();
            var onThumb = event.clientY >= thumb.top && event.clientY <= thumb.bottom;
            dragOffset = onThumb ? event.clientY - thumb.top : thumb.height / 2;

            track.setPointerCapture(event.pointerId);
            if (!onThumb) {
                scrollToPointer(event.clientY);
            }
        });

        $track.on('pointermove', function (e) {
            if (dragOffset !== null) {
                scrollToPointer(e.originalEvent.clientY);
            }
        });

        $track.on('pointerup pointercancel lostpointercapture', function () {
            dragOffset = null;
        });

        // Mouse wheel while the pointer is over the bar itself
        track.addEventListener('wheel', function (event) {
            var unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? scroll.clientHeight : 1;
            event.preventDefault();
            scroll.scrollTop += event.deltaY * unit;
        }, { passive: false });

        // Start from the top each time the modal is opened
        $modal.on('hidden.bs.modal', function () {
            resetOnOpen = true;
        });
        $modal.on('shown.bs.modal', update);

        // Screen rotation, window resize, fonts loading, content changes
        if ('ResizeObserver' in window) {
            var observer = new ResizeObserver(update);
            observer.observe(scroll);
            observer.observe($modal.find('.ctm-content')[0]);
        } else {
            $(window).on('resize', update);
        }
    });
})(jQuery);
