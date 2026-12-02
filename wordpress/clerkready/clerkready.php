<?php
/**
 * Plugin Name:       ClerkReady – Accessible agendas
 * Plugin URI:        https://www.getclerkready.com/dashboard/wordpress
 * Description:       Turns agenda, minutes and notice PDFs from your Media Library into accessible web pages (WCAG 2.1 AA) and adds an “Accessible version” link next to every link to those PDFs.
 * Version:           1.0.0
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            ClerkReady by Swiss Digital Studio
 * Author URI:        https://www.getclerkready.com
 * License:           GPL-2.0-or-later
 * Text Domain:       clerkready
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'CLERKREADY_API', 'https://srcvnqfgtazupuzwznrr.supabase.co/functions/v1/clerkready-ingest' );
define( 'CLERKREADY_ANON', 'sb_publishable_YUwom0kvnMbpn8Rpug1FaA_1H35zkY_' );

/* ---------- Settings ---------- */

add_action( 'admin_menu', function () {
	add_options_page( 'ClerkReady', 'ClerkReady', 'manage_options', 'clerkready', 'clerkready_settings_page' );
} );

add_action( 'admin_init', function () {
	register_setting( 'clerkready', 'clerkready_key', array( 'sanitize_callback' => 'sanitize_text_field' ) );
	register_setting( 'clerkready', 'clerkready_auto', array( 'sanitize_callback' => 'absint' ) );
	register_setting( 'clerkready', 'clerkready_link_text', array( 'sanitize_callback' => 'sanitize_text_field' ) );
} );

function clerkready_link_text() {
	$t = get_option( 'clerkready_link_text' );
	return $t ? $t : __( 'Accessible version', 'clerkready' );
}

function clerkready_request( $body, $timeout = 150 ) {
	$key = get_option( 'clerkready_key' );
	if ( ! $key ) {
		return new WP_Error( 'clerkready', __( 'Add your ClerkReady key in Settings → ClerkReady first.', 'clerkready' ) );
	}
	$res = wp_remote_post( CLERKREADY_API, array(
		'timeout' => $timeout,
		'headers' => array(
			'Content-Type'     => 'application/json',
			'apikey'           => CLERKREADY_ANON,
			'x-clerkready-key' => $key,
		),
		'body'    => wp_json_encode( $body ),
	) );
	if ( is_wp_error( $res ) ) {
		return $res;
	}
	$data = json_decode( wp_remote_retrieve_body( $res ), true );
	if ( wp_remote_retrieve_response_code( $res ) >= 300 ) {
		return new WP_Error( 'clerkready', isset( $data['error'] ) ? $data['error'] : __( 'ClerkReady could not convert this PDF.', 'clerkready' ) );
	}
	return $data;
}

function clerkready_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$status = '';
	if ( isset( $_GET['settings-updated'] ) && get_option( 'clerkready_key' ) ) {
		$ping   = clerkready_request( array( 'action' => 'ping' ), 20 );
		$status = is_wp_error( $ping )
			? '<div class="notice notice-error"><p>' . esc_html( $ping->get_error_message() ) . '</p></div>'
			: '<div class="notice notice-success"><p>' . esc_html__( 'Connected to ClerkReady.', 'clerkready' ) . ( ! empty( $ping['organization'] ) ? ' ' . esc_html( $ping['organization'] ) : '' ) . '</p></div>';
	}
	?>
	<div class="wrap">
		<h1>ClerkReady</h1>
		<?php echo $status; // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts above ?>
		<p><?php esc_html_e( 'Make your PDFs accessible from the Media Library. Get your key in your ClerkReady workspace, under WordPress.', 'clerkready' ); ?>
			<a href="https://www.getclerkready.com/dashboard/wordpress" target="_blank" rel="noopener"><?php esc_html_e( 'Open my workspace', 'clerkready' ); ?></a></p>
		<form method="post" action="options.php">
			<?php settings_fields( 'clerkready' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="clerkready_key"><?php esc_html_e( 'Your ClerkReady key', 'clerkready' ); ?></label></th>
					<td><input type="password" id="clerkready_key" name="clerkready_key" class="regular-text" autocomplete="off" value="<?php echo esc_attr( get_option( 'clerkready_key' ) ); ?>" placeholder="crk_…"></td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'New PDFs', 'clerkready' ); ?></th>
					<td><label><input type="checkbox" name="clerkready_auto" value="1" <?php checked( 1, (int) get_option( 'clerkready_auto' ) ); ?>> <?php esc_html_e( 'Convert new PDFs automatically when they are uploaded', 'clerkready' ); ?></label></td>
				</tr>
				<tr>
					<th scope="row"><label for="clerkready_link_text"><?php esc_html_e( 'Link text', 'clerkready' ); ?></label></th>
					<td><input type="text" id="clerkready_link_text" name="clerkready_link_text" class="regular-text" value="<?php echo esc_attr( clerkready_link_text() ); ?>">
						<p class="description"><?php esc_html_e( 'Shown next to every link to a converted PDF.', 'clerkready' ); ?></p></td>
				</tr>
			</table>
			<?php submit_button( __( 'Save', 'clerkready' ) ); ?>
		</form>
	</div>
	<?php
}

/* ---------- Conversion ---------- */

function clerkready_convert_attachment( $id ) {
	$file = get_attached_file( $id );
	if ( ! $file || 'application/pdf' !== get_post_mime_type( $id ) || ! file_exists( $file ) ) {
		return new WP_Error( 'clerkready', __( 'This file is not a PDF.', 'clerkready' ) );
	}
	if ( filesize( $file ) > 15 * MB_IN_BYTES ) {
		return new WP_Error( 'clerkready', __( 'This PDF is larger than 15 MB.', 'clerkready' ) );
	}
	update_post_meta( $id, '_clerkready_status', 'working' );
	$res = clerkready_request( array(
		'pdf'      => base64_encode( file_get_contents( $file ) ), // phpcs:ignore WordPress.WP.AlternativeFunctions
		'fileName' => basename( $file ),
	) );
	if ( is_wp_error( $res ) ) {
		update_post_meta( $id, '_clerkready_status', 'error' );
		update_post_meta( $id, '_clerkready_error', $res->get_error_message() );
		return $res;
	}
	update_post_meta( $id, '_clerkready_status', 'done' );
	update_post_meta( $id, '_clerkready_url', esc_url_raw( $res['url'] ) );
	update_post_meta( $id, '_clerkready_report', esc_url_raw( $res['report_url'] ) );
	update_post_meta( $id, '_clerkready_todo', (int) $res['todo'] );
	delete_post_meta( $id, '_clerkready_error' );
	return $res;
}

// Automatic conversion runs in the background, so uploads stay fast.
add_action( 'add_attachment', function ( $id ) {
	if ( get_option( 'clerkready_auto' ) && 'application/pdf' === get_post_mime_type( $id ) ) {
		update_post_meta( $id, '_clerkready_status', 'queued' );
		wp_schedule_single_event( time() + 5, 'clerkready_convert_event', array( $id ) );
	}
} );
add_action( 'clerkready_convert_event', 'clerkready_convert_attachment' );

/* ---------- Media Library ---------- */

add_filter( 'media_row_actions', function ( $actions, $post ) {
	if ( 'application/pdf' === $post->post_mime_type && current_user_can( 'upload_files' ) ) {
		$url = wp_nonce_url( admin_url( 'admin-post.php?action=clerkready_convert&id=' . $post->ID ), 'clerkready_convert_' . $post->ID );
		$label = get_post_meta( $post->ID, '_clerkready_url', true ) ? __( 'Convert again', 'clerkready' ) : __( 'Make accessible', 'clerkready' );
		$actions['clerkready'] = '<a href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
	}
	return $actions;
}, 10, 2 );

add_action( 'admin_post_clerkready_convert', function () {
	$id = isset( $_GET['id'] ) ? absint( $_GET['id'] ) : 0;
	if ( ! $id || ! current_user_can( 'upload_files' ) || ! check_admin_referer( 'clerkready_convert_' . $id ) ) {
		wp_die( esc_html__( 'Not allowed.', 'clerkready' ) );
	}
	$res = clerkready_convert_attachment( $id );
	$msg = is_wp_error( $res ) ? 'error' : 'done';
	wp_safe_redirect( add_query_arg( array( 'clerkready' => $msg, 'clerkready_id' => $id ), admin_url( 'upload.php?mode=list' ) ) );
	exit;
} );

add_action( 'admin_notices', function () {
	if ( empty( $_GET['clerkready'] ) || empty( $_GET['clerkready_id'] ) ) {
		return;
	}
	$id = absint( $_GET['clerkready_id'] );
	if ( 'done' === $_GET['clerkready'] ) {
		$todo = (int) get_post_meta( $id, '_clerkready_todo', true );
		echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Your accessible page is ready.', 'clerkready' ) . ' <a href="' . esc_url( get_post_meta( $id, '_clerkready_url', true ) ) . '" target="_blank" rel="noopener">' . esc_html__( 'Open it', 'clerkready' ) . '</a>'
			. ( $todo ? ' · <a href="' . esc_url( get_post_meta( $id, '_clerkready_report', true ) ) . '" target="_blank" rel="noopener">' . esc_html( sprintf( _n( '%d thing to check', '%d things to check', $todo, 'clerkready' ), $todo ) ) . '</a>' : '' ) . '</p></div>';
	} else {
		echo '<div class="notice notice-error is-dismissible"><p>' . esc_html( get_post_meta( $id, '_clerkready_error', true ) ?: __( 'The conversion failed.', 'clerkready' ) ) . '</p></div>';
	}
} );

add_filter( 'manage_media_columns', function ( $cols ) {
	$cols['clerkready'] = __( 'Accessible version', 'clerkready' );
	return $cols;
} );
add_action( 'manage_media_custom_column', function ( $col, $id ) {
	if ( 'clerkready' !== $col || 'application/pdf' !== get_post_mime_type( $id ) ) {
		return;
	}
	$status = get_post_meta( $id, '_clerkready_status', true );
	$url    = get_post_meta( $id, '_clerkready_url', true );
	if ( 'done' === $status && $url ) {
		echo '<a href="' . esc_url( $url ) . '" target="_blank" rel="noopener">' . esc_html__( 'Ready', 'clerkready' ) . '</a>';
	} elseif ( 'queued' === $status || 'working' === $status ) {
		esc_html_e( 'Converting…', 'clerkready' );
	} elseif ( 'error' === $status ) {
		echo '<span style="color:#b32d2e">' . esc_html__( 'Failed', 'clerkready' ) . '</span>';
	} else {
		echo '—';
	}
}, 10, 2 );

/* ---------- Front end: “Accessible version” next to PDF links ---------- */

add_filter( 'the_content', function ( $html ) {
	if ( false === stripos( $html, '.pdf' ) ) {
		return $html;
	}
	return preg_replace_callback( '#<a\s[^>]*href=(["\'])([^"\']+\.pdf)\1[^>]*>.*?</a>#is', function ( $m ) {
		$id  = attachment_url_to_postid( $m[2] );
		$url = $id ? get_post_meta( $id, '_clerkready_url', true ) : '';
		if ( ! $url ) {
			return $m[0];
		}
		return $m[0] . ' <a class="clerkready-link" href="' . esc_url( $url ) . '">(' . esc_html( clerkready_link_text() ) . ')</a>';
	}, $html );
}, 20 );

// [clerkready id="123"] prints the accessible link for one PDF anywhere.
add_shortcode( 'clerkready', function ( $atts ) {
	$id  = absint( shortcode_atts( array( 'id' => 0 ), $atts )['id'] );
	$url = $id ? get_post_meta( $id, '_clerkready_url', true ) : '';
	return $url ? '<a class="clerkready-link" href="' . esc_url( $url ) . '">' . esc_html( clerkready_link_text() ) . '</a>' : '';
} );
