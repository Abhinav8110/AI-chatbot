import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";

export default function ChatInput({ onSend, onStop, loading }) {
  const [value, setValue] = useState("");
  const [image, setImage] = useState(null);
  const fileRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [value]);

  const submit = (event) => {
    event.preventDefault();
    if ((!value.trim() && !image) || loading) return;
    onSend(value, image);
    setValue("");
    setImage(null);
  };

  const selectImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return;
    if (file.size > 10 * 1024 * 1024) return;

    const objectUrl = URL.createObjectURL(file);
    const imageElement = new window.Image();
    imageElement.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(imageElement.width, imageElement.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(imageElement.width * scale));
      canvas.height = Math.max(1, Math.round(imageElement.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      context.drawImage(imageElement, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      setImage({
        name: file.name,
        dataUrl: canvas.toDataURL("image/jpeg", 0.85),
      });
    };
    imageElement.onerror = () => URL.revokeObjectURL(objectUrl);
    imageElement.src = objectUrl;
  };

  return (
    <form className="chat-form" onSubmit={submit}>
      {image && (
        <div className="image-preview">
          <img src={image.dataUrl} alt={image.name} />
          <button type="button" onClick={() => setImage(null)} aria-label="Remove image">
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }
        }}
        placeholder="Message AI Assistant..."
        rows={1}
        maxLength={10000}
        aria-label="Message"
      />
      <div className="composer-toolbar">
        <span className="composer-hint">Enter to send <span>·</span> Shift + Enter for a new line</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={selectImage}
          hidden
        />
        <button type="button" className="attach-button" onClick={() => fileRef.current?.click()} disabled={loading} aria-label="Attach image">
          <Icon name="image" size={16} />
        </button>
        {loading ? (
          <button type="button" className="send-button stop-button" onClick={onStop} aria-label="Stop generation">
            <Icon name="stop" size={16} />
          </button>
        ) : (
          <button type="submit" className="send-button" disabled={!value.trim() && !image} aria-label="Send message">
            <Icon name="send" size={16} />
          </button>
        )}
      </div>
    </form>
  );
}
