package com.laundryku.backend.service;
import java.util.Collection;

/** Membuat ID berikutnya dari angka terbesar yang ada (aman walau ada data yang dihapus). */
public final class IdGenerator {
    private IdGenerator() {}
    public static String next(String prefix, int width, Collection<String> existing) {
        long max = 0;
        for (String id : existing) {
            if (id == null || !id.startsWith(prefix + "-")) continue;
            try { max = Math.max(max, Long.parseLong(id.substring(prefix.length() + 1))); } catch (NumberFormatException ignored) {}
        }
        return String.format("%s-%0" + width + "d", prefix, max + 1);
    }
}
