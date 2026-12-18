const sanitizeHtml = require("sanitize-html");

const sanitizeContent = (content) => {
    return sanitizeHtml(content, {
        allowedTags: [
            "p",
            "b",
            "strong",
            "i",
            "em",
            "ul",
            "ol",
            "li",
            "h2",
            "h3",
            "blockquote"
        ],

        allowedAttributes: {}
    });
};

module.exports = sanitizeContent;