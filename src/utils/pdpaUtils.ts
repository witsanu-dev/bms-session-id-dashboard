/**
 * Formats a name to be PDPA compliant.
 * Example: "นพ.สมชาย รักดี" -> "นพ.สมชาย ร."
 * Example: "พญ.มานี ใจดี" -> "พญ.มานี จ."
 * Example: "John Doe" -> "John D."
 */
export function maskName(name: string): string {
    if (!name) return '';

    const parts = name.trim().split(/\s+/);
    if (parts.length <= 1) return name;

    const lastName = parts[parts.length - 1];
    const allExceptLast = parts.slice(0, parts.length - 1).join(' ');

    return `${allExceptLast} ${lastName.charAt(0)}.`;
}
