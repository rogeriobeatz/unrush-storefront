<?php
/**
 * UNRUSH — canonical public storefront redirects.
 *
 * Install as a small mu-plugin or include from the active child theme only
 * after the Next.js cart/checkout and payment return flow have passed QA.
 */
defined( 'ABSPATH' ) || exit;

add_action( 'template_redirect', function () {
    // Never redirect administration, login, REST, AJAX, cron, previews or
    // payment/API callbacks. Woo order-pay and order-received must remain
    // available until the headless confirmation/return flow replaces them.
    if (
        is_admin()
        || wp_doing_ajax()
        || wp_doing_cron()
        || is_preview()
        || ( defined( 'REST_REQUEST' ) && REST_REQUEST )
        || isset( $_GET['wpvibe_preview'] )
        || isset( $_GET['rest_route'] )
        || isset( $_GET['wc-api'] )
        || isset( $_GET['wc-ajax'] )
        || ( function_exists( 'is_order_received_page' ) && is_order_received_page() )
        || ( function_exists( 'is_wc_endpoint_url' ) && is_wc_endpoint_url( 'order-pay' ) )
    ) {
        return;
    }

    $destination = '';

    if ( function_exists( 'is_cart' ) && is_cart() ) {
        $destination = 'https://unrush.com.br/carrinho';
    } elseif ( function_exists( 'is_checkout' ) && is_checkout() ) {
        $destination = 'https://unrush.com.br/checkout';
    } elseif ( function_exists( 'is_shop' ) && is_shop() ) {
        $destination = 'https://unrush.com.br/loja';
    } elseif ( is_singular( 'product' ) ) {
        $slug = (string) get_post_field( 'post_name', get_queried_object_id() );
        if ( '' !== $slug ) {
            $destination = 'https://unrush.com.br/produto/' . rawurlencode( $slug );
        }
    } elseif ( is_front_page() ) {
        $destination = 'https://unrush.com.br/';
    }

    if ( '' === $destination ) {
        return;
    }

    // Preserve only known campaign/attribution parameters; discard add-to-cart,
    // variation IDs, session/query tokens and arbitrary third-party parameters.
    $tracking_keys = array( 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid' );
    $tracking = array();
    foreach ( $tracking_keys as $key ) {
        if ( isset( $_GET[ $key ] ) && is_scalar( $_GET[ $key ] ) ) {
            $tracking[ $key ] = sanitize_text_field( wp_unslash( (string) $_GET[ $key ] ) );
        }
    }
    if ( $tracking ) {
        $destination = add_query_arg( $tracking, $destination );
    }

    wp_redirect( esc_url_raw( $destination ), 301, 'UNRUSH Headless Storefront' );
    exit;
}, 0 );
