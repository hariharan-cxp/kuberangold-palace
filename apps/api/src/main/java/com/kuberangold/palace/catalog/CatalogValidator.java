package com.kuberangold.palace.catalog;

import java.math.BigDecimal;
import java.net.URI;
import java.util.HashSet;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Validation rules for staff catalog edits. Each failure becomes a 400 with a message staff can act on. */
final class CatalogValidator {
    private static final Set<String> STATUSES = Set.of("draft", "published", "archived");
    private static final Set<String> METALS = Set.of("gold", "silver");
    /** Images served by the storefront itself: under apps/web/public/images/, or photos staff uploaded (/media/{id}.webp). */
    private static final String LOCAL_IMAGE = "/images/[a-zA-Z0-9/_-]+\\.(jpg|jpeg|png|webp|avif)|/media/" + MediaController.NAME;

    private CatalogValidator() {}

    static void validateProduct(Product product, Set<String> categorySlugs) {
        require(isSlug(product.slug()) && !"new".equals(product.slug()) && product.status() != null && STATUSES.contains(product.status()), "Enter a valid slug and status.");
        require(categorySlugs.contains(product.category()), "Choose a category.");
        ProductDetails details = product.details();
        require(details != null && isText(details.name(), 120) && details.metal() != null && METALS.contains(details.metal()), "Enter the product name and metal.");
        require(details.description() == null || details.description().length() <= 3000, "Description must be 3,000 characters or fewer.");
        require(details.media() != null && details.media().size() <= 8 && details.media().stream().allMatch(CatalogValidator::isValidMedia), "Provide valid image URLs and alt text.");
        require(product.variants() != null && product.variants().size() <= 30, "Enter up to 30 variants.");
        require(product.lowStockAt() == null || (product.lowStockAt() >= 0 && product.lowStockAt() <= 999), "Enter a low-stock level from 0 to 999.");
        if ("published".equals(product.status())) {
            require(isText(details.description(), 3000) && !details.media().isEmpty() && !product.variants().isEmpty(),
                "Publishing requires a description, photo, and at least one variant.");
        }
        Set<String> skus = new HashSet<>();
        for (Variant variant : product.variants()) {
            // A blank SKU is a new variant whose SKU the service assigns (KGP-RNG-0042-12); a given one must be well formed and unique.
            require(variant != null && (variant.sku() == null || variant.sku().isBlank()
                || (variant.sku().matches("[A-Z0-9][A-Z0-9-]{1,49}") && skus.add(variant.sku()))),
                "Enter a unique SKU using uppercase letters, numbers and hyphens.");
            require(variant.stock() >= 0, "Stock cannot be negative.");
            BigDecimal price = decimal(variant.price(), 12, 2);
            require(price.signum() > 0, "Price must be greater than zero.");
            VariantDetails spec = variant.details();
            require(spec != null && isText(spec.size(), 60) && isText(spec.purity(), 60), "Enter a size and purity for each variant.");
            require(decimal(spec.weight(), 7, 3).signum() > 0, "Weight must be greater than zero.");
            if (spec.metalCharge() != null || spec.makingCharge() != null || spec.stoneCharge() != null || spec.tax() != null) {
                BigDecimal total = decimal(spec.metalCharge(), 12, 2).add(decimal(spec.makingCharge(), 12, 2))
                    .add(decimal(spec.stoneCharge(), 12, 2)).add(decimal(spec.tax(), 12, 2));
                require(total.compareTo(price) == 0, "Price components must add up to the selling price.");
            }
        }
    }

    static void validateCollection(String slug, ProductCollection collection) {
        require(slug.equals(collection.slug()) && isSlug(slug), "Enter a valid collection slug.");
        require(isText(collection.name(), 120) && isValidMedia(new Media(collection.image(), collection.imageAlt())), "Enter a name and a valid image with alt text.");
        require(collection.products() != null && collection.products().size() <= 100, "Select up to 100 products.");
        require(collection.homepagePosition() == null || (collection.homepagePosition() >= 1 && collection.homepagePosition() <= 99),
            "Enter a homepage position from 1 to 99.");
    }

    /** Name up to 60 characters; the photo is optional, but a photo needs alt text; the order is 1 to 99 or unset. */
    static void validateCategory(String slug, Category category) {
        require(category != null && slug.equals(category.slug()) && isSlug(slug) && !"new".equals(slug), "Enter a valid category slug.");
        require(isText(category.name(), 60), "Enter a category name of up to 60 characters.");
        boolean noPhoto = (category.image() == null || category.image().isBlank()) && (category.imageAlt() == null || category.imageAlt().isBlank());
        require(noPhoto || isValidMedia(new Media(category.image(), category.imageAlt())),
            "Enter a photo as a path under /images or an https:// address, with alt text, or leave both empty.");
        require(category.position() == null || (category.position() >= 1 && category.position() <= 99), "Enter a display order from 1 to 99.");
    }

    static boolean isValidMedia(Media media) {
        if (media == null || !isText(media.alt(), 180) || !isText(media.url(), 1000)) return false;
        if (media.url().matches(LOCAL_IMAGE)) return true;
        try {
            URI uri = URI.create(media.url());
            return "https".equals(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    static boolean isText(String value, int max) {
        return value != null && !value.isBlank() && value.length() <= max;
    }

    static boolean isSlug(String value) {
        return value != null && value.length() <= 100 && value.matches("[a-z0-9]+(-[a-z0-9]+)*");
    }

    static void require(boolean condition, String message) {
        if (!condition) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static BigDecimal decimal(String input, int digits, int scale) {
        require(input != null && input.matches("[0-9]{1," + digits + "}(\\.[0-9]{1," + scale + "})?"), "Enter a valid non-negative decimal amount.");
        return new BigDecimal(input);
    }
}
