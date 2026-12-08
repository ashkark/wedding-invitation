# Database Architecture Documentation
## Pranaya Studio — PostgreSQL Normalized Schema

All tables use **UUIDv4 primary keys**, explicit `created_at` and `updated_at` UTC timestamps (`TIMESTAMPTZ`), appropriate foreign key `ON DELETE` cascades, composite indexes for hot query paths, and soft deletion (`deleted_at TIMESTAMPTZ NULL`) on user-owned and business-critical records.

**Monetary Policy:** All currency prices, discounts, taxes, order totals, and refund amounts are stored as **64-bit integer minor units** (e.g., `149900` = ₹1,499.00 INR; `5999` = $59.99 USD).  
**JSONB Policy:** Used strictly for genuinely dynamic configuration (`design_config`, `supported_sections`, `custom_questions`, `custom_answers`, `metadata_json`, `snapshot_data`)—never as a monolithic document store.

---

## Domain 1: Authentication & RBAC (7 Tables)

1. **`users`**: `id (PK)`, `email (UNIQUE)`, `phone`, `full_name`, `password_hash (Argon2id)`, `preferred_language`, `is_active`, `is_verified`, `is_suspended`, `privacy_consent_at`, `last_login_at`, `deleted_at`, timestamps.
2. **`roles`**: `id (PK)`, `name (UNIQUE)`, `display_name`, `description`, `is_system`.
3. **`permissions`**: `id (PK)`, `code (UNIQUE, e.g. 'templates:write')`, `module`, `description`.
4. **`user_roles`**: `id (PK)`, `user_id (FK -> users)`, `role_id (FK -> roles)`, `assigned_by (FK -> users)`, `UNIQUE(user_id, role_id)`.
5. **`role_permissions`**: `id (PK)`, `role_id (FK -> roles)`, `permission_id (FK -> permissions)`, `UNIQUE(role_id, permission_id)`.
6. **`refresh_tokens`**: `id (PK)`, `user_id (FK -> users)`, `token_hash (UNIQUE)`, `family_id`, `expires_at`, `revoked_at`, `replaced_by_id`. *(Supports refresh-token rotation & reuse theft detection.)*
7. **`login_sessions`**: `id (PK)`, `user_id (FK -> users)`, `ip_address`, `user_agent`, `device_label`, `expires_at`, `is_active`.

---

## Domain 2: Template Marketplace (9 Tables)

8. **`template_categories`**: `id (PK)`, `slug (UNIQUE)`, `name`, `group_type` (`indian_traditional | religious | western | design_style`), `description`, `display_order`, `is_active`.
9. **`templates`**: `id (PK)`, `code (UNIQUE, e.g. 'KRL-001')`, `slug (UNIQUE)`, `name`, `description`, `category_id (FK)`, `subcategory`, `country`, `state`, `region`, `tradition_type` (`traditional | modern | fusion`), `luxury_tier` (`budget | standard | luxury | royal`), `orientation` (`portrait | square | responsive`), `is_premium`, `is_featured`, `is_active`, `popularity_score`, `display_order`, `default_language`, `supported_sections (JSONB)`, `design_config (JSONB)`, `preview_desktop_url`, `preview_mobile_url`, `thumbnail_url`, `deleted_at`.
10. **`template_assets`**: `id (PK)`, `template_id (FK)`, `asset_type` (`background | border | motif | crest | hero_illustration | thumbnail | desktop_preview | mobile_preview`), `storage_key`, `public_url`, `mime_type`, `metadata_json (JSONB)`, `display_order`.
11. **`tags`**: `id (PK)`, `slug (UNIQUE)`, `name`, `tag_type` (`religion | community | style | wedding_type | element | color`).
12. **`template_tags`**: `id (PK)`, `template_id (FK)`, `tag_type`, `value`. *(Denormalized fast faceted search attributes alongside normalized tags.)*
13. **`template_tag_mapping`**: `id (PK)`, `template_id (FK)`, `tag_id (FK)`, `UNIQUE(template_id, tag_id)`.
14. **`template_regional_mapping`**: `id (PK)`, `template_id (FK)`, `country`, `state`, `region`, `community`, `religion`.
15. **`template_colour_palettes`**: `id (PK)`, `template_id (FK)`, `name`, `primary_hex`, `secondary_hex`, `accent_hex`, `background_hex`, `text_hex`, `is_default`.
16. **`template_pricing`**: `id (PK)`, `template_id (FK)`, `currency`, `amount_minor`, `sale_amount_minor`, `plan_code`, `is_active`.

---

## Domain 3: Digital Invitations (11 Tables)

17. **`invitations`**: `id (PK)`, `user_id (FK)`, `template_id (FK)`, `palette_id (FK nullable)`, `slug (UNIQUE)`, `title`, `status` (`draft | published | unpublished | expired | archived`), `wedding_category`, `religion_style`, `invitation_language`, `website_timezone`, `time_format` (`12h | 24h`), `wedding_date`, `plan_id (FK nullable)`, `is_paid`, `guest_limit`, `expires_at`, `published_at`, `view_count`, `deleted_at`.
18. **`invitation_couple_details`**: `id (PK)`, `invitation_id (UNIQUE FK)`, `bride_full_name`, `groom_full_name`, `bride_display_name`, `groom_display_name`, `bride_photo_key`, `groom_photo_key`, `couple_photo_key`, `bride_dob`, `groom_dob`, `love_story`, `couple_description`, `invitation_wording`.
19. **`invitation_family_details`**: `id (PK)`, `invitation_id (UNIQUE FK)`, `show_family_section`, `bride_father_name`, `bride_mother_name`, `bride_family_name`, `bride_family_address`, `bride_family_photo_key`, `groom_father_name`, `groom_mother_name`, `groom_family_name`, `groom_family_address`, `groom_family_photo_key`, `cultural_blessing_header`.
20. **`invitation_venues`**: `id (PK)`, `invitation_id (FK)`, `venue_name`, `address_line`, `city`, `state`, `country`, `postal_code`, `google_maps_url`, `latitude`, `longitude`, `embed_enabled`.
21. **`invitation_events`**: `id (PK)`, `invitation_id (FK)`, `venue_id (FK nullable)`, `event_type`, `event_name`, `event_date`, `start_time`, `end_time`, `venue_name`, `address`, `google_maps_url`, `description`, `dress_code`, `event_image_key`, `rsvp_enabled`, `sort_order`.
22. **`invitation_photos`**: `id (PK)`, `invitation_id (FK)`, `storage_key`, `thumbnail_key`, `caption`, `alt_text`, `width`, `height`, `sort_order`, `is_cover`.
23. **`invitation_music`**: `id (PK)`, `invitation_id (UNIQUE FK)`, `source_type` (`library | custom_upload | none`), `library_track_id`, `track_title`, `artist_name`, `audio_storage_key`, `is_enabled`, `volume_percent`, `autoplay_after_interaction`.
24. **`invitation_sections`**: `id (PK)`, `invitation_id (FK)`, `section_key` (`hero | couple | family | countdown | story | events | gallery | maps | rsvp | wishes | gift | music`), `is_visible`, `title_override`, `background_override`, `sort_order`, `config_json (JSONB)`.
25. **`invitation_customisations`**: `id (PK)`, `invitation_id (UNIQUE FK)`, `primary_color`, `secondary_color`, `accent_color`, `background_color`, `text_color`, `heading_font`, `body_font`, `font_scale` (`sm | md | lg`), `gallery_layout` (`grid | masonry | carousel | slideshow`), `animation_preset` (`subtle | floral_drift | royal_reveal | none`), `decorative_motif`, `display_format` (`scroll_story | card_deck`), `gift_enabled`, `gift_side` (`both | bride | groom`), `gift_upi_id`, `gift_qr_storage_key`, `gift_bank_details (JSONB)`, `rsvp_custom_questions (JSONB)`, `custom_styles (JSONB)`.
26. **`invitation_versions`**: `id (PK)`, `invitation_id (FK)`, `version_number`, `created_by (FK)`, `change_summary`, `snapshot_data (JSONB)`.
27. **`invitation_publish_history`**: `id (PK)`, `invitation_id (FK)`, `action` (`published | unpublished | expired | archived | restored`), `actor_id (FK)`, `slug_snapshot`, `notes`, `created_at`.

---

## Domain 4: Guests & RSVP (8 Tables)

28. **`guests`**: `id (PK)`, `invitation_id (FK)`, `full_name`, `email`, `phone`, `whatsapp_number`, `category` (`bride_family | groom_family | friends | relatives | colleagues | vip | other`), `household_name`, `max_party_size`, `personal_greeting`, `invite_status` (`pending | sent | opened | rsvped`), `added_by_contributor_name`, `deleted_at`.
29. **`guest_groups`**: `id (PK)`, `invitation_id (FK)`, `name`, `group_type` (`family | household | friends | office | custom`), `contributor_token (UNIQUE nullable)`, `contributor_can_edit`.
30. **`guest_group_mapping`**: `id (PK)`, `guest_id (FK)`, `group_id (FK)`, `UNIQUE(guest_id, group_id)`.
31. **`guest_invitation_links`**: `id (PK)`, `guest_id (UNIQUE FK)`, `invitation_id (FK)`, `token (UNIQUE)`, `opened_count`, `first_opened_at`, `last_opened_at`, `sent_at`, `sent_channel`.
32. **`guest_rsvps`**: `id (PK)`, `invitation_id (FK)`, `guest_id (FK nullable)`, `event_id (FK nullable)`, `respondent_name`, `respondent_email`, `respondent_phone`, `attendance_status` (`attending | not_attending | maybe`), `guest_count`, `dietary_requirements`, `notes`, `submitted_at`.
33. **`guest_rsvp_answers`**: `id (PK)`, `rsvp_id (FK)`, `question_key`, `question_label`, `answer_text`.
34. **`guest_wishes`**: `id (PK)`, `invitation_id (FK)`, `guest_id (FK nullable)`, `sender_name`, `relationship_label`, `message`, `is_approved`, `is_hidden`.
35. **`guest_activity_logs`**: `id (PK)`, `invitation_id (FK)`, `guest_id (FK nullable)`, `activity_type` (`link_generated | link_sent | link_opened | rsvp_submitted | wish_posted`), `metadata_json (JSONB)`.

---

## Domain 5: Wedding Video Marketplace & Production (11 Tables)

36. **`video_categories`**: `id (PK)`, `slug (UNIQUE)`, `name`, `description`, `display_order`, `is_active`.
37. **`video_templates`**: `id (PK)`, `code (UNIQUE)`, `slug (UNIQUE)`, `title`, `description`, `category_id (FK)`, `duration_seconds`, `orientation` (`portrait | landscape | square`), `resolution` (`1080p | 4K`), `thumbnail_url`, `sample_video_url`, `is_featured`, `is_active`, `display_order`, `customisation_options (JSONB)`, `deleted_at`.
38. **`video_assets`**: `id (PK)`, `video_template_id (FK)`, `asset_type` (`thumbnail | sample_mp4 | preview_gif | storyboard`), `storage_key`, `public_url`, `duration_seconds`.
39. **`video_pricing`**: `id (PK)`, `video_template_id (FK)`, `package_name` (`Standard | Signature | Royal Custom`), `currency`, `amount_minor`, `requires_quote`, `delivery_days`, `revisions_included`, `features_json (JSONB)`, `is_active`.
40. **`video_orders`**: `id (PK)`, `order_number (UNIQUE)`, `user_id (FK)`, `video_template_id (FK)`, `pricing_id (FK nullable)`, `status` (14 production states), `payment_status` (`unpaid | pending | paid | quote_requested | refunded`), `assigned_to_user_id (FK nullable)`, `currency`, `quoted_amount_minor`, `expected_delivery_date`, `revision_count`, `delivery_method` (`dashboard_and_email | whatsapp_and_email | all`), `deleted_at`.
41. **`video_order_details`**: `id (PK)`, `video_order_id (UNIQUE FK)`, `bride_name`, `groom_name`, `wedding_date`, `engagement_date`, `preferred_language`, `wedding_location`, `desired_text`, `preferred_color_scheme`, `preferred_music`, `video_concept`, `special_instructions`, `customer_email`, `customer_whatsapp`.
42. **`video_order_photos`**: `id (PK)`, `video_order_id (FK)`, `photo_category` (`couple | bride_solo | groom_solo | family | reference`), `storage_key`, `original_filename`, `mime_type`, `file_size_bytes`, `consent_confirmed`.
43. **`video_order_status_history`**: `id (PK)`, `video_order_id (FK)`, `from_status`, `to_status`, `changed_by (FK)`, `comment`.
44. **`video_order_notes`**: `id (PK)`, `video_order_id (FK)`, `author_id (FK)`, `is_internal`, `note_text`.
45. **`video_revisions`**: `id (PK)`, `video_order_id (FK)`, `revision_number`, `requested_by (FK)`, `feedback_text`, `preview_storage_key`, `status` (`requested | in_progress | preview_uploaded | approved`).
46. **`video_deliveries`**: `id (PK)`, `video_order_id (FK)`, `delivery_type` (`preview | final`), `storage_key`, `delivery_message`, `download_expires_at`, `email_sent`, `whatsapp_sent`, `delivered_by (FK)`, `delivered_at`.

---

## Domain 6: Payments, Coupons & Pricing (7 Tables)

47. **`pricing_plans`**: `id (PK)`, `code (UNIQUE)`, `name`, `description`, `plan_type` (`invitation | bundle | addon`), `currency`, `amount_minor`, `tax_rate_bps`, `guest_limit`, `allows_mp4_export`, `allows_pdf_export`, `allows_custom_slug`, `validity_days`, `features_json (JSONB)`, `is_active`.
48. **`coupons`**: `id (PK)`, `code (UNIQUE)`, `description`, `discount_type` (`percentage | fixed_minor`), `discount_value`, `max_discount_minor`, `min_order_minor`, `applicable_to` (`all | invitation | video`), `max_redemptions`, `redemption_count`, `valid_from`, `valid_until`, `is_active`.
49. **`payment_orders`**: `id (PK)`, `order_reference (UNIQUE)`, `user_id (FK)`, `entity_type` (`invitation | video_order`), `entity_id (UUID)`, `plan_id (FK nullable)`, `coupon_id (FK nullable)`, `gateway_provider` (`razorpay | cashfree`), `gateway_order_id (UNIQUE nullable)`, `currency`, `subtotal_minor`, `discount_minor`, `tax_minor`, `total_minor`, `status` (`created | pending | paid | failed | refunded`), `idempotency_key (UNIQUE)`.
50. **`payment_transactions`**: `id (PK)`, `payment_order_id (FK)`, `gateway_payment_id (UNIQUE nullable)`, `gateway_signature`, `payment_method` (`upi | card | netbanking | wallet`), `amount_minor`, `currency`, `status` (`authorized | captured | failed`), `failure_reason`, `raw_payload (JSONB)`.
51. **`payment_webhooks`**: `id (PK)`, `provider`, `event_id (UNIQUE)`, `event_type`, `signature_verified`, `processed`, `payload (JSONB)`, `error_message`.
52. **`refunds`**: `id (PK)`, `payment_order_id (FK)`, `gateway_refund_id`, `amount_minor`, `reason`, `status` (`requested | processed | failed`), `initiated_by (FK)`.
53. **`coupon_redemptions`**: `id (PK)`, `coupon_id (FK)`, `user_id (FK)`, `payment_order_id (FK)`, `discount_applied_minor`.

---

## Domain 7: Notifications (4 Tables)

54. **`notifications`**: `id (PK)`, `user_id (FK)`, `title`, `body`, `category`, `action_url`, `is_read`, `read_at`.
55. **`notification_templates`**: `id (PK)`, `code (UNIQUE)`, `channel` (`email | whatsapp`), `name`, `subject_template`, `body_template`, `variables_schema (JSONB)`, `is_active`.
56. **`email_logs`**: `id (PK)`, `user_id (FK nullable)`, `recipient_email`, `template_code`, `subject`, `status` (`queued | sent | failed`), `provider_message_id`, `error_message`.
57. **`whatsapp_logs`**: `id (PK)`, `user_id (FK nullable)`, `recipient_phone`, `template_code`, `payload_json (JSONB)`, `status` (`queued | sent | fallback_link | failed`), `provider_message_id`, `error_message`.

---

## Domain 8: Administration, CMS & Wishlist (8 Tables)

58. **`wishlists`**: `id (PK)`, `user_id (FK)`, `template_id (FK)`, `UNIQUE(user_id, template_id)`.
59. **`admin_activity_logs`**: `id (PK)`, `admin_user_id (FK)`, `action`, `resource_type`, `resource_id`, `summary`, `ip_address`.
60. **`audit_logs`**: `id (PK)`, `actor_id (FK nullable)`, `actor_email`, `action`, `entity_type`, `entity_id`, `before_state (JSONB)`, `after_state (JSONB)`, `ip_address`, `user_agent`.
61. **`support_tickets`**: `id (PK)`, `ticket_number (UNIQUE)`, `user_id (FK)`, `subject`, `category`, `priority`, `status` (`open | in_progress | awaiting_customer | resolved | closed`), `related_entity_type`, `related_entity_id`.
62. **`support_messages`**: `id (PK)`, `ticket_id (FK)`, `sender_id (FK)`, `is_staff_reply`, `message_body`.
63. **`website_content`**: `id (PK)`, `section_key (UNIQUE)`, `title`, `subtitle`, `content_json (JSONB)`, `is_published`, `display_order`. *(Manages Hero, How It Works, Why Choose Us, Testimonials, FAQs, About, Footer, Contact.)*
64. **`banners`**: `id (PK)`, `slug (UNIQUE)`, `title`, `subtitle`, `cta_label`, `cta_url`, `image_url`, `placement`, `is_active`, `starts_at`, `ends_at`.
65. **`application_settings`**: `id (PK)`, `setting_key (UNIQUE)`, `setting_value (JSONB)`, `is_public`, `description`.
