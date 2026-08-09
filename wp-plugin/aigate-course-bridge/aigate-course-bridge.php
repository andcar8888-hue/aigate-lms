<?php
/**
 * Plugin Name: AiGate Course Bridge
 * Description: REST endpoints (aigate/v1) for full course & category CRUD, wrapping Tutor LMS's
 *              "courses" post type and "course-category" taxonomy. Built because the installed
 *              Tutor LMS Free tier does not expose write access to courses/categories over REST.
 *              Authenticate requests with a WP Application Password (Users -> Profile ->
 *              Application Passwords) belonging to an administrator account — never the main
 *              wp-admin login password.
 * Version:     0.1.0
 * Author:      AiGate Academy
 */

defined('ABSPATH') || exit;

define('AIGATE_BRIDGE_NAMESPACE', 'aigate/v1');
define('AIGATE_BRIDGE_COURSE_POST_TYPE', 'courses');
define('AIGATE_BRIDGE_CATEGORY_TAXONOMY', 'course-category');
define('AIGATE_BRIDGE_VIDEO_META_KEY', '_aigate_youtube_id');

/**
 * Every route requires an authenticated request from a user who can manage_options
 * (i.e. an administrator, authenticated via WP Application Password Basic Auth).
 */
function aigate_bridge_permission_check() {
    return current_user_can('manage_options');
}

function aigate_bridge_check_tutor_active() {
    if (!post_type_exists(AIGATE_BRIDGE_COURSE_POST_TYPE)) {
        return new WP_Error(
            'aigate_tutor_missing',
            'Tutor LMS course post type not found — is Tutor LMS active?',
            ['status' => 500]
        );
    }
    return true;
}

add_action('rest_api_init', function () {
    register_rest_route(AIGATE_BRIDGE_NAMESPACE, '/courses', [
        [
            'methods'             => WP_REST_Server::READABLE,
            'callback'            => 'aigate_bridge_list_courses',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
        [
            'methods'             => WP_REST_Server::CREATABLE,
            'callback'            => 'aigate_bridge_create_course',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
    ]);

    register_rest_route(AIGATE_BRIDGE_NAMESPACE, '/courses/(?P<id>\d+)', [
        [
            'methods'             => WP_REST_Server::READABLE,
            'callback'            => 'aigate_bridge_get_course',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
        [
            'methods'             => WP_REST_Server::EDITABLE,
            'callback'            => 'aigate_bridge_update_course',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
        [
            'methods'             => WP_REST_Server::DELETABLE,
            'callback'            => 'aigate_bridge_delete_course',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
    ]);

    register_rest_route(AIGATE_BRIDGE_NAMESPACE, '/categories', [
        [
            'methods'             => WP_REST_Server::READABLE,
            'callback'            => 'aigate_bridge_list_categories',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
        [
            'methods'             => WP_REST_Server::CREATABLE,
            'callback'            => 'aigate_bridge_create_category',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
    ]);

    register_rest_route(AIGATE_BRIDGE_NAMESPACE, '/categories/(?P<id>\d+)', [
        [
            'methods'             => WP_REST_Server::EDITABLE,
            'callback'            => 'aigate_bridge_update_category',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
        [
            'methods'             => WP_REST_Server::DELETABLE,
            'callback'            => 'aigate_bridge_delete_category',
            'permission_callback' => 'aigate_bridge_permission_check',
        ],
    ]);
});

// --- Courses ---------------------------------------------------------------

function aigate_bridge_serialize_course($post) {
    $terms = wp_get_post_terms($post->ID, AIGATE_BRIDGE_CATEGORY_TAXONOMY, ['fields' => 'all']);
    return [
        'id'         => $post->ID,
        'title'      => get_the_title($post),
        'slug'       => $post->post_name,
        'status'     => $post->post_status,
        'excerpt'    => get_the_excerpt($post),
        'content'    => $post->post_content,
        'thumbnail'  => get_the_post_thumbnail_url($post, 'medium') ?: null,
        'categories' => array_map(function ($term) {
            return ['id' => $term->term_id, 'name' => $term->name, 'slug' => $term->slug];
        }, $terms),
        'videoId'    => get_post_meta($post->ID, AIGATE_BRIDGE_VIDEO_META_KEY, true) ?: null,
        'createdAt'  => $post->post_date_gmt,
        'updatedAt'  => $post->post_modified_gmt,
    ];
}

function aigate_bridge_list_courses(WP_REST_Request $request) {
    $check = aigate_bridge_check_tutor_active();
    if (is_wp_error($check)) return $check;

    $posts = get_posts([
        'post_type'      => AIGATE_BRIDGE_COURSE_POST_TYPE,
        'post_status'    => ['publish', 'draft', 'pending', 'private'],
        'posts_per_page' => -1,
        'orderby'        => 'date',
        'order'          => 'DESC',
    ]);

    return rest_ensure_response(array_map('aigate_bridge_serialize_course', $posts));
}

function aigate_bridge_get_course(WP_REST_Request $request) {
    $post = get_post((int) $request['id']);
    if (!$post || $post->post_type !== AIGATE_BRIDGE_COURSE_POST_TYPE) {
        return new WP_Error('aigate_not_found', 'Course not found', ['status' => 404]);
    }
    return rest_ensure_response(aigate_bridge_serialize_course($post));
}

function aigate_bridge_create_course(WP_REST_Request $request) {
    $check = aigate_bridge_check_tutor_active();
    if (is_wp_error($check)) return $check;

    $title = sanitize_text_field($request->get_param('title'));
    if (!$title) {
        return new WP_Error('aigate_invalid', 'title is required', ['status' => 400]);
    }

    $post_id = wp_insert_post([
        'post_type'    => AIGATE_BRIDGE_COURSE_POST_TYPE,
        'post_title'   => $title,
        'post_content' => wp_kses_post($request->get_param('content') ?: ''),
        'post_status'  => in_array($request->get_param('status'), ['publish', 'draft'], true)
            ? $request->get_param('status')
            : 'draft',
    ], true);

    if (is_wp_error($post_id)) {
        return $post_id;
    }

    $category_ids = $request->get_param('categoryIds');
    if (is_array($category_ids)) {
        wp_set_object_terms($post_id, array_map('intval', $category_ids), AIGATE_BRIDGE_CATEGORY_TAXONOMY);
    }

    $video_id = $request->get_param('videoId');
    if ($video_id !== null) {
        update_post_meta($post_id, AIGATE_BRIDGE_VIDEO_META_KEY, sanitize_text_field($video_id));
    }

    return rest_ensure_response(aigate_bridge_serialize_course(get_post($post_id)));
}

function aigate_bridge_update_course(WP_REST_Request $request) {
    $post = get_post((int) $request['id']);
    if (!$post || $post->post_type !== AIGATE_BRIDGE_COURSE_POST_TYPE) {
        return new WP_Error('aigate_not_found', 'Course not found', ['status' => 404]);
    }

    $update = ['ID' => $post->ID];
    if ($request->get_param('title') !== null) {
        $update['post_title'] = sanitize_text_field($request->get_param('title'));
    }
    if ($request->get_param('content') !== null) {
        $update['post_content'] = wp_kses_post($request->get_param('content'));
    }
    if (in_array($request->get_param('status'), ['publish', 'draft'], true)) {
        $update['post_status'] = $request->get_param('status');
    }

    $result = wp_update_post($update, true);
    if (is_wp_error($result)) {
        return $result;
    }

    $category_ids = $request->get_param('categoryIds');
    if (is_array($category_ids)) {
        wp_set_object_terms($post->ID, array_map('intval', $category_ids), AIGATE_BRIDGE_CATEGORY_TAXONOMY);
    }

    $video_id = $request->get_param('videoId');
    if ($video_id !== null) {
        update_post_meta($post->ID, AIGATE_BRIDGE_VIDEO_META_KEY, sanitize_text_field($video_id));
    }

    return rest_ensure_response(aigate_bridge_serialize_course(get_post($post->ID)));
}

function aigate_bridge_delete_course(WP_REST_Request $request) {
    $post = get_post((int) $request['id']);
    if (!$post || $post->post_type !== AIGATE_BRIDGE_COURSE_POST_TYPE) {
        return new WP_Error('aigate_not_found', 'Course not found', ['status' => 404]);
    }
    wp_trash_post($post->ID);
    return rest_ensure_response(['deleted' => true, 'id' => $post->ID]);
}

// --- Categories --------------------------------------------------------------

function aigate_bridge_serialize_term($term) {
    return ['id' => $term->term_id, 'name' => $term->name, 'slug' => $term->slug, 'count' => $term->count];
}

function aigate_bridge_list_categories(WP_REST_Request $request) {
    $terms = get_terms(['taxonomy' => AIGATE_BRIDGE_CATEGORY_TAXONOMY, 'hide_empty' => false]);
    if (is_wp_error($terms)) {
        return $terms;
    }
    return rest_ensure_response(array_map('aigate_bridge_serialize_term', $terms));
}

function aigate_bridge_create_category(WP_REST_Request $request) {
    $name = sanitize_text_field($request->get_param('name'));
    if (!$name) {
        return new WP_Error('aigate_invalid', 'name is required', ['status' => 400]);
    }
    $result = wp_insert_term($name, AIGATE_BRIDGE_CATEGORY_TAXONOMY);
    if (is_wp_error($result)) {
        return $result;
    }
    return rest_ensure_response(aigate_bridge_serialize_term(get_term($result['term_id'])));
}

function aigate_bridge_update_category(WP_REST_Request $request) {
    $term_id = (int) $request['id'];
    $args = [];
    if ($request->get_param('name') !== null) {
        $args['name'] = sanitize_text_field($request->get_param('name'));
    }
    $result = wp_update_term($term_id, AIGATE_BRIDGE_CATEGORY_TAXONOMY, $args);
    if (is_wp_error($result)) {
        return $result;
    }
    return rest_ensure_response(aigate_bridge_serialize_term(get_term($term_id)));
}

function aigate_bridge_delete_category(WP_REST_Request $request) {
    $term_id = (int) $request['id'];
    $result = wp_delete_term($term_id, AIGATE_BRIDGE_CATEGORY_TAXONOMY);
    if (is_wp_error($result) || $result === false) {
        return new WP_Error('aigate_not_found', 'Category not found', ['status' => 404]);
    }
    return rest_ensure_response(['deleted' => true, 'id' => $term_id]);
}
