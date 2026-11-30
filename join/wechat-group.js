(() => {
  const panel = document.getElementById("wechat-group");
  if (!panel) return;
  const deadline = Date.parse(panel.dataset.qrExpires);
  const invitation = document.getElementById("wechat-invitation");
  const message = document.getElementById("wechat-qr-status");
  const open = document.getElementById("wechat-qr-open");
  const image = document.getElementById("wechat-qr-image");

  function showCurrentCode() {
    const remaining = deadline - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) {
      invitation.hidden = true;
      image.removeAttribute("src");
      open.removeAttribute("href");
      message.textContent = "这张群码已到期。更新后可在这里查看新码。";
      message.hidden = false;
      return;
    }
    open.href = panel.dataset.qrImage;
    image.src = panel.dataset.qrImage;
    message.hidden = true;
    invitation.hidden = false;
    window.setTimeout(showCurrentCode, Math.min(remaining, 2147483647));
  }

  showCurrentCode();
})();
