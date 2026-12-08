# Entity Relationship Diagrams
## Pranaya Studio PostgreSQL Schema

### 1. Authentication, RBAC & Wishlist

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : belongs_to
    users ||--o{ refresh_tokens : owns
    users ||--o{ login_sessions : creates
    users ||--o{ wishlists : saves

    users {
        uuid id PK
        string email UK
        string full_name
        string password_hash
        boolean is_active
        timestamp deleted_at
    }
    roles {
        uuid id PK
        string name UK
    }
    permissions {
        uuid id PK
        string code UK
        string module
    }
```

### 2. Template Marketplace

```mermaid
erDiagram
    template_categories ||--o{ templates : contains
    templates ||--o{ template_assets : has_art
    templates ||--o{ template_colour_palettes : offers
    templates ||--o{ template_pricing : priced_by
    templates ||--o{ template_regional_mapping : targets
    templates ||--o{ template_tag_mapping : tagged
    tags ||--o{ template_tag_mapping : links
    templates ||--o{ wishlists : wishlisted_in

    templates {
        uuid id PK
        string code UK
        string slug UK
        string name
        uuid category_id FK
        string country
        string state
        string luxury_tier
        boolean is_premium
        jsonb design_config
    }
```

### 3. Digital Invitations & Guests

```mermaid
erDiagram
    users ||--o{ invitations : owns
    templates ||--o{ invitations : styles
    invitations ||--|| invitation_couple_details : has_couple
    invitations ||--|| invitation_family_details : has_family
    invitations ||--|| invitation_music : plays
    invitations ||--|| invitation_customisations : styles_with
    invitations ||--o{ invitation_venues : locates
    invitations ||--o{ invitation_events : schedules
    invitation_venues ||--o{ invitation_events : hosts
    invitations ||--o{ invitation_photos : displays
    invitations ||--o{ invitation_sections : orders
    invitations ||--o{ invitation_versions : snapshots
    invitations ||--o{ invitation_publish_history : logs
    invitations ||--o{ guests : invites
    invitations ||--o{ guest_groups : organizes
    guests ||--o{ guest_group_mapping : joins
    guest_groups ||--o{ guest_group_mapping : contains
    guests ||--|| guest_invitation_links : uses_link
    invitations ||--o{ guest_rsvps : collects
    guest_rsvps ||--o{ guest_rsvp_answers : answers
    invitations ||--o{ guest_wishes : receives
```

### 4. Wedding Videos, Payments, Notifications & Admin

```mermaid
erDiagram
    video_categories ||--o{ video_templates : groups
    video_templates ||--o{ video_assets : previews
    video_templates ||--o{ video_pricing : packages
    users ||--o{ video_orders : places
    video_templates ||--o{ video_orders : commissions
    video_orders ||--|| video_order_details : specifies
    video_orders ||--o{ video_order_photos : uploads
    video_orders ||--o{ video_order_status_history : tracks
    video_orders ||--o{ video_order_notes : annotates
    video_orders ||--o{ video_revisions : revises
    video_orders ||--o{ video_deliveries : delivers

    users ||--o{ payment_orders : initiates
    payment_orders ||--o{ payment_transactions : settles
    payment_orders ||--o{ refunds : refunds
    coupons ||--o{ coupon_redemptions : applies_to
    payment_orders ||--o{ coupon_redemptions : uses

    users ||--o{ support_tickets : opens
    support_tickets ||--o{ support_messages : threads
    users ||--o{ notifications : receives
```
