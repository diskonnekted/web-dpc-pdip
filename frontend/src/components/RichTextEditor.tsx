import React, { useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import {
  Bold, Italic, Strikethrough, Heading2, Heading3, List, ListOrdered,
  Quote, Link2, Undo2, Redo2, ImagePlus, Loader2, Link as LinkUnlink, Captions
} from 'lucide-react';
import axios from 'axios';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
}

// Figcaption: teks caption di bawah foto (editable langsung di editor)
const Figcaption = Node.create({
  name: 'figcaption',
  content: 'inline*',
  marks: '',
  parseHTML() {
    return [{ tag: 'figcaption' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['figcaption', mergeAttributes(HTMLAttributes), 0];
  },
});

// Figure: foto + caption menjadi satu blok yang tidak terpisah
const Figure = Node.create({
  name: 'figure',
  group: 'block',
  content: 'image figcaption',
  defining: true,
  isolating: true,
  parseHTML() {
    return [{ tag: 'figure' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['figure', mergeAttributes(HTMLAttributes), 0];
  },
});

/** Upload satu file gambar ke backend, kembalikan URL publiknya. */
export async function uploadImageFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  const response = await axios.post(`${API_URL}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
    },
  });
  return response.data.url as string;
}

const ToolbarButton = ({
  onClick, active, disabled, title, children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={`p-2 rounded-md transition-colors ${
      active
        ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-700'
    } disabled:opacity-40 disabled:cursor-not-allowed`}
  >
    {children}
  </button>
);

const RichTextEditor = ({ content, onChange }: RichTextEditorProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const figureInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Image.configure({ inline: false, allowBase64: false }),
      Figure,
      Figcaption,
    ],
    content,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'prose-editor focus:outline-none min-h-[280px] px-4 py-3 text-gray-900 dark:text-gray-100',
      },
      // Drag & drop file gambar langsung ke editor
      handleDrop: (_view, event, _slice, moved) => {
        if (moved || !event.dataTransfer?.files?.length) return false;
        const file = event.dataTransfer.files[0];
        if (!file.type.startsWith('image/')) return false;
        event.preventDefault();
        handleFile(file);
        return true;
      },
      // Paste gambar dari clipboard
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              handleFile(file);
              return true;
            }
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: e }) => {
      onChange(e.getHTML());
    },
  });

  const handleFile = async (file: File) => {
    if (!editor) return;
    setIsUploading(true);
    try {
      const url = await uploadImageFile(file);
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Gagal mengunggah gambar.';
      alert(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageClick = () => fileInputRef.current?.click();

  const handleFigureClick = () => figureInputRef.current?.click();

  // Foto + caption: pilih file → isi caption → upload → sisip <figure><img><figcaption>
  const handleFigureInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;
    const caption = window.prompt('Caption foto (tampil di bawah foto, bisa diedit nanti):', '') || '';
    setIsUploading(true);
    try {
      const url = await uploadImageFile(file);
      editor
        .chain()
        .focus()
        .insertContent([
          {
            type: 'figure',
            content: [
              { type: 'image', attrs: { src: url, alt: caption || 'foto' } },
              { type: 'figcaption', content: caption ? [{ type: 'text', text: caption }] : [] },
            ],
          },
          { type: 'paragraph' },
        ])
        .run();
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Gagal mengunggah gambar.';
      alert(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = ''; // reset agar file sama bisa dipilih lagi
  };

  const addLink = () => {
    if (!editor) return;
    const previousUrl = (editor.getAttributes('link').href as string) || '';
    const url = window.prompt('Masukkan URL link:', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  if (!editor) {
    return (
      <div className="border border-gray-300 dark:border-zinc-700 rounded-lg min-h-[280px] flex items-center justify-center">
        <Loader2 size={20} className="animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="border border-gray-300 dark:border-zinc-700 rounded-lg overflow-hidden bg-white dark:bg-zinc-800 focus-within:ring-2 focus-within:ring-brand-red focus-within:border-brand-red">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-900">
        <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold (Ctrl+B)">
          <Bold size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic (Ctrl+I)">
          <Italic size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')} title="Strikethrough">
          <Strikethrough size={16} />
        </ToolbarButton>
        <span className="w-px h-5 bg-gray-300 dark:bg-zinc-700 mx-1" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Judul Bagian (H2)">
          <Heading2 size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Sub Judul (H3)">
          <Heading3 size={16} />
        </ToolbarButton>
        <span className="w-px h-5 bg-gray-300 dark:bg-zinc-700 mx-1" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet List">
          <List size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered List">
          <ListOrdered size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Kutipan">
          <Quote size={16} />
        </ToolbarButton>
        <span className="w-px h-5 bg-gray-300 dark:bg-zinc-700 mx-1" />
        <ToolbarButton onClick={addLink} active={editor.isActive('link')} title="Sisipkan Link">
          {editor.isActive('link') ? <LinkUnlink size={16} /> : <Link2 size={16} />}
        </ToolbarButton>
        <ToolbarButton onClick={handleImageClick} disabled={isUploading} title="Sisipkan Gambar (bisa juga drag & drop / paste)">
          {isUploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
        </ToolbarButton>
        <ToolbarButton onClick={handleFigureClick} disabled={isUploading} title="Foto + Caption (caption diisi manual, tampil di bawah foto)">
          <Captions size={16} />
        </ToolbarButton>
        <span className="w-px h-5 bg-gray-300 dark:bg-zinc-700 mx-1" />
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo">
          <Undo2 size={16} />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo">
          <Redo2 size={16} />
        </ToolbarButton>
        {isUploading && (
          <span className="ml-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <Loader2 size={12} className="animate-spin" /> Mengunggah gambar...
          </span>
        )}
      </div>

      <EditorContent editor={editor} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileInputChange}
      />

      <input
        ref={figureInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFigureInputChange}
      />
    </div>
  );
};

export default RichTextEditor;
