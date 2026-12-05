// Main navigation: (page slug, label, icon path). The private work journal
// (todo.html) and the interview hub (interview.html) are still published but
// are not listed here; Slides covers the interview material.
pub const NAV: [(&str, &str, &str); 5] = [
    ("index", "Portfolio", "M3 4h18v16H3z M3 10h18 M10 10v10"),
    ("resume", "Resume", "M5 3h10l4 4v14H5z M9 11h6 M9 15h6"),
    (
        "presentation",
        "Slides",
        "M2 4h20 M4 4v12h16V4 M12 16v3l-4 3 M12 19l4 3",
    ),
    ("video", "Video", "M3 5h18v14H3z M10 9l5 3-5 3z"),
    (
        "workspace",
        "Workspace",
        "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    ),
];
