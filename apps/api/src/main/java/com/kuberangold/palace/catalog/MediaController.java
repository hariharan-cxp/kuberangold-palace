package com.kuberangold.palace.catalog;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Photos staff upload for products, collections and categories. The web app resizes each upload (or a copy of a pasted
 * link) to WebP without camera or location data, then stores it here; the storefront serves it at /media/{id}.webp.
 * Files are kept when a photo is removed from a product, so its history and undo still show it.
 */
@RestController
class MediaController {
    static final String NAME = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.webp";
    private static final int MAX_BYTES = 10 * 1024 * 1024;

    private final StaffSessionService staff;
    private final Path directory;

    MediaController(StaffSessionService staff, @Value("${palace.media.dir:../../media-uploads}") String directory) {
        this.staff = staff;
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    /** Stores one processed WebP photo and returns its address. Staff with catalog access only. */
    @PostMapping(value = "/catalog/staff/media", consumes = "image/webp")
    Map<String, String> upload(@RequestHeader(value = "Authorization", required = false) String authorization, HttpServletRequest request)
            throws IOException {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        byte[] bytes;
        try (InputStream in = request.getInputStream()) {
            bytes = in.readNBytes(MAX_BYTES + 1);
        }
        if (bytes.length > MAX_BYTES || !isWebp(bytes)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Upload a WebP photo of up to 10 MB.");
        }
        Files.createDirectories(directory);
        String name = UUID.randomUUID() + ".webp";
        Path temporary = Files.createTempFile(directory, "upload-", ".part");
        try {
            Files.write(temporary, bytes);
            Files.move(temporary, directory.resolve(name), StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(temporary);
        }
        return Map.of("url", "/media/" + name);
    }

    /** Serves a stored photo. Names are random and files never change, so browsers may keep them for a year. */
    @GetMapping("/media/{name}")
    ResponseEntity<Resource> photo(@PathVariable String name) {
        if (!name.matches(NAME) || !Files.isRegularFile(directory.resolve(name))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("image/webp"))
            .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
            .header("X-Content-Type-Options", "nosniff")
            .body(new FileSystemResource(directory.resolve(name)));
    }

    /** A RIFF container of type WEBP whose declared size matches the bytes received. */
    private static boolean isWebp(byte[] bytes) {
        if (bytes.length < 16) return false;
        String riff = new String(Arrays.copyOfRange(bytes, 0, 4), StandardCharsets.US_ASCII);
        String webp = new String(Arrays.copyOfRange(bytes, 8, 12), StandardCharsets.US_ASCII);
        long declared = (bytes[4] & 0xffL) | (bytes[5] & 0xffL) << 8 | (bytes[6] & 0xffL) << 16 | (bytes[7] & 0xffL) << 24;
        return "RIFF".equals(riff) && "WEBP".equals(webp) && declared + 8 == bytes.length;
    }
}
