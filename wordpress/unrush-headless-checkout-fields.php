<?php
/**
 * UNRUSH headless checkout fields for WooCommerce Store API.
 *
 * Load this file from the active child theme (or convert it to a small plugin)
 * before the storefront enables headless order creation.
 */
defined( 'ABSPATH' ) || exit;

if ( ! function_exists( 'unrush_checkout_sanitize_document' ) ) {
    function unrush_checkout_sanitize_document( $value ) {
        return strtoupper( preg_replace( '/[^0-9A-Za-z]/', '', (string) $value ) );
    }
}

if ( ! function_exists( 'unrush_checkout_valid_cpf' ) ) {
    function unrush_checkout_valid_cpf( $document ) {
        if ( ! preg_match( '/^[0-9]{11}$/', $document ) || preg_match( '/^(\d)\1{10}$/', $document ) ) {
            return false;
        }
        $sum = 0;
        for ( $i = 0; $i < 9; $i++ ) {
            $sum += (int) $document[ $i ] * ( 10 - $i );
        }
        $first = ( $sum * 10 ) % 11;
        $first = 10 === $first ? 0 : $first;
        if ( $first !== (int) $document[9] ) {
            return false;
        }
        $sum = 0;
        for ( $i = 0; $i < 10; $i++ ) {
            $sum += (int) $document[ $i ] * ( 11 - $i );
        }
        $second = ( $sum * 10 ) % 11;
        $second = 10 === $second ? 0 : $second;
        return $second === (int) $document[10];
    }
}

if ( ! function_exists( 'unrush_checkout_valid_cnpj' ) ) {
    function unrush_checkout_valid_cnpj( $document ) {
        if ( ! preg_match( '/^[A-Z0-9]{12}[0-9]{2}$/', $document ) ) {
            return false;
        }
        $calculate = static function( $base, $weights ) {
            $sum = 0;
            foreach ( str_split( $base ) as $index => $character ) {
                $sum += ( ord( $character ) - 48 ) * $weights[ $index ];
            }
            $remainder = $sum % 11;
            return $remainder < 2 ? 0 : 11 - $remainder;
        };
        $first = $calculate( substr( $document, 0, 12 ), array( 5,4,3,2,9,8,7,6,5,4,3,2 ) );
        if ( $first !== (int) $document[12] ) {
            return false;
        }
        $second = $calculate( substr( $document, 0, 12 ) . (string) $first, array( 6,5,4,3,2,9,8,7,6,5,4,3,2 ) );
        return $second === (int) $document[13];
    }
}

/**
 * Register one order-level document field and two address-level fields.
 * CPF/CNPJ belongs to the buyer/order; number and neighborhood belong to both
 * billing and shipping addresses.
 */
add_action( 'woocommerce_init', function() {
    if ( ! function_exists( 'woocommerce_register_additional_checkout_field' ) ) {
        return;
    }

    woocommerce_register_additional_checkout_field( array(
        'id'                => 'unrush/document',
        'label'             => 'CPF ou CNPJ',
        'location'          => 'order',
        'type'              => 'text',
        'required'          => true,
        'sanitize_callback' => 'unrush_checkout_sanitize_document',
        'validate_callback' => static function( $value ) {
            $document = unrush_checkout_sanitize_document( $value );
            $valid = 11 === strlen( $document )
                ? unrush_checkout_valid_cpf( $document )
                : ( 14 === strlen( $document ) && unrush_checkout_valid_cnpj( $document ) );
            if ( ! $valid ) {
                return new WP_Error( 'unrush_invalid_document', 'Informe um CPF ou CNPJ válido.' );
            }
        },
        'attributes' => array(
            'autocomplete' => 'off',
            'inputmode'    => 'text',
            'maxlength'    => 18,
        ),
    ) );

    woocommerce_register_additional_checkout_field( array(
        'id'                => 'unrush/address-number',
        'label'             => 'Número',
        'location'          => 'address',
        'type'              => 'text',
        'required'          => true,
        'sanitize_callback' => 'sanitize_text_field',
        'attributes'        => array(
            'autocomplete' => 'address-line2',
            'maxlength'    => 20,
        ),
    ) );

    woocommerce_register_additional_checkout_field( array(
        'id'                => 'unrush/neighborhood',
        'label'             => 'Bairro',
        'location'          => 'address',
        'type'              => 'text',
        'required'          => true,
        'sanitize_callback' => 'sanitize_text_field',
        'attributes'        => array(
            'autocomplete' => 'address-level3',
            'maxlength'    => 100,
        ),
    ) );
}, 20 );

/**
 * Mirror the new Additional Checkout Fields values to the legacy meta keys
 * consumed by Campos Checkout Brasileiro / existing order exports and gateways.
 */
add_action( 'woocommerce_set_additional_field_value', function( $key, $value, $group, $object ) {
    if ( ! is_object( $object ) || ! method_exists( $object, 'update_meta_data' ) ) {
        return;
    }

    if ( 'unrush/document' === $key && 'other' === $group ) {
        $document = unrush_checkout_sanitize_document( $value );
        $is_cpf = 11 === strlen( $document );
        $object->update_meta_data( 'billing_document', $document );
        $object->update_meta_data( 'billing_persontype', $is_cpf ? '1' : '2' );
        $object->update_meta_data( 'billing_cpf', $is_cpf ? $document : '' );
        $object->update_meta_data( 'billing_cnpj', $is_cpf ? '' : $document );
        return;
    }

    $prefix = 'billing' === $group
        ? 'billing_'
        : ( 'shipping' === $group ? 'shipping_' : '' );

    if ( '' === $prefix ) {
        return;
    }

    if ( 'unrush/address-number' === $key ) {
        $object->update_meta_data( $prefix . 'number', sanitize_text_field( $value ) );
    } elseif ( 'unrush/neighborhood' === $key ) {
        $object->update_meta_data( $prefix . 'neighborhood', sanitize_text_field( $value ) );
    }
}, 10, 4 );
