
const ipInput = document.getElementById("ipInput");
const resultBody = document.getElementById("resultBody");
const summary = document.getElementById("summary");

let ipList = [];

function isValidIPv4(ip) {
    const parts = ip.split(".");

    if (parts.length !== 4) return false;

    return parts.every(part => {
        if (!/^\d+$/.test(part)) return false;
        if (part.length > 1 && part.startsWith("0")) return false;

        const number = Number(part);
        return number >= 0 && number <= 255;
    });
}

document.getElementById("checkBtn").addEventListener("click", () => {
    const entries = ipInput.value
        .split(/[\s,;]+/)
        .map(ip => ip.trim())
        .filter(Boolean);

    ipList = [...new Set(entries)];

    if (ipList.length === 0) {
        alert("Please enter IP addresses.");
        return;
    }

    resultBody.innerHTML = "";

    let validCount = 0;
    let invalidCount = 0;

    ipList.forEach((ip, index) => {
        const valid = isValidIPv4(ip);

        if (valid) validCount++;
        else invalidCount++;

        const row = document.createElement("tr");

        const cells = [
            index + 1,
            ip,
            valid ? "Valid IP" : "Invalid IP",
            valid ? "Not checked" : "—"
        ];

        cells.forEach((value, cellIndex) => {
            const td = document.createElement("td");
            td.textContent = value;

            if (cellIndex === 2) {
                td.className = valid ? "valid" : "invalid";
            }

            row.appendChild(td);
        });

        const actionCell = document.createElement("td");

        if (valid) {
            const link = document.createElement("a");
            link.href = "https://www.senderscore.org/";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Open Sender Score";
            link.style.color = "#10d6a0";
            actionCell.appendChild(link);
        } else {
            actionCell.textContent = "Invalid IP";
        }

        row.appendChild(actionCell);
        resultBody.appendChild(row);
    });

    summary.textContent =
        `Total: ${ipList.length} | Valid: ${validCount} | Invalid: ${invalidCount}`;
});

document.getElementById("clearBtn").addEventListener("click", () => {
    ipInput.value = "";
    ipList = [];
    resultBody.innerHTML = "<tr><td colspan='5'>Enter IP addresses above.</td></tr>";
    summary.textContent = "No IP addresses added yet.";
});

document.getElementById("copyBtn").addEventListener("click", async () => {
    const validIPs = ipList.filter(isValidIPv4);
    await navigator.clipboard.writeText(validIPs.join("\n"));
    alert("Valid IP addresses copied!");
});

document.getElementById("exportBtn").addEventListener("click", () => {
    const rows = [["S.No", "IP Address", "Status", "Sender Score"]];

    ipList.forEach((ip, index) => {
        rows.push([
            index + 1,
            ip,
            isValidIPv4(ip) ? "Valid" : "Invalid",
            "Not checked"
        ]);
    });

    const csv = rows.map(row =>
        row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sender-score-ip-list.csv";
    link.click();

    URL.revokeObjectURL(url);
});
