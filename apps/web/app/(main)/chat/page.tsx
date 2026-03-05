'use client';

import type { PromptInputMessage } from '@/components/ai-elements/prompt-input';
import type { DynamicToolUIPart, FileUIPart, UIMessage } from 'ai';

import { Attachment, AttachmentPreview, AttachmentRemove, Attachments } from '@/components/ai-elements/attachments';
import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from '@/components/ai-elements/prompt-input';
import { SpeechInput } from '@/components/ai-elements/speech-input';
import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion';
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from '@/components/ai-elements/tool';
import { envConfig } from '@/config';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { GlobeIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useCallback, useMemo, useState } from 'react';

const SUGGESTIONS = [
  'Which are the trending SKUs for the month of March?',
  'What is the inventory level of the SKU 123456?',
  '',
];

const AttachmentItem = ({
  attachment,
  onRemove,
}: {
  attachment: FileUIPart & { id: string };
  onRemove: (id: string) => void;
}) => {
  const handleRemove = useCallback(() => {
    onRemove(attachment.id);
  }, [onRemove, attachment.id]);

  return (
    <Attachment data={attachment} onRemove={handleRemove}>
      <AttachmentPreview />
      <AttachmentRemove />
    </Attachment>
  );
};

const PromptInputAttachmentsDisplay = () => {
  const attachments = usePromptInputAttachments();

  const handleRemove = useCallback(
    (id: string) => {
      attachments.remove(id);
    },
    [attachments],
  );

  if (attachments.files.length === 0) {
    return null;
  }

  return (
    <Attachments variant='inline'>
      {attachments.files.map((attachment) => (
        <AttachmentItem attachment={attachment} key={attachment.id} onRemove={handleRemove} />
      ))}
    </Attachments>
  );
};

const ToolPart = ({ part }: { part: DynamicToolUIPart }) => (
  <Tool>
    <ToolHeader state={part.state} toolName={part.toolName} type='dynamic-tool' />
    <ToolContent>
      {part.input !== undefined && <ToolInput input={part.input} />}
      <ToolOutput errorText={part.errorText} output={part.output} />
    </ToolContent>
  </Tool>
);

const MessageParts = ({ message }: { message: UIMessage }) => (
  <>
    {message.parts.map((part, index) => {
      if (part.type === 'text') {
        return (
          <MessageContent key={index}>
            <MessageResponse>{part.text}</MessageResponse>
          </MessageContent>
        );
      }
      if (part.type === 'dynamic-tool') {
        return <ToolPart key={`${part.toolCallId}-${index}`} part={part} />;
      }
      return null;
    })}
  </>
);

export default function ChatPage() {
  const { data: session } = useSession();
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [speechText, setSpeechText] = useState('');

  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({
      api: `${envConfig.apiUrl}/api/deep-agent/chat`,
      headers: {
        Authorization: `Bearer ${session?.user.token}`,
      },
    }),
  });

  const isGenerating = status === 'submitted' || status === 'streaming';
  const showSuggestions = messages.length === 0;

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      const text = message.text || speechText;
      if (!text.trim() && !message.files?.length) return;

      sendMessage({ text: text || 'Sent with attachments' });
      setSpeechText('');
    },
    [sendMessage, speechText],
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      sendMessage({ text: suggestion });
    },
    [sendMessage],
  );

  const handleTranscriptionChange = useCallback((transcript: string) => {
    setSpeechText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  }, []);

  const toggleWebSearch = useCallback(() => {
    setUseWebSearch((prev) => !prev);
  }, []);

  const isSubmitDisabled = useMemo(() => isGenerating && !stop, [isGenerating, stop]);

  return (
    <div className='flex h-dvh w-full flex-col'>
      <Conversation className='flex-1'>
        <ConversationContent className='mx-auto w-full max-w-3xl'>
          {messages.map((message) => (
            <Message from={message.role} key={message.id}>
              <MessageParts message={message} />
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className='shrink-0 pb-4'>
        {showSuggestions && (
          <Suggestions className='mb-3 px-4'>
            {SUGGESTIONS.map((suggestion) => (
              <Suggestion key={suggestion} onClick={handleSuggestionClick} suggestion={suggestion} />
            ))}
          </Suggestions>
        )}

        <div className='mx-auto w-full max-w-3xl px-4'>
          <PromptInput globalDrop multiple onSubmit={handleSubmit}>
            <PromptInputHeader>
              <PromptInputAttachmentsDisplay />
            </PromptInputHeader>
            <PromptInputBody>
              <PromptInputTextarea
                placeholder='Ask anything...'
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
              />
            </PromptInputBody>
            <PromptInputFooter>
              <PromptInputTools>
                <PromptInputActionMenu>
                  <PromptInputActionMenuTrigger />
                  <PromptInputActionMenuContent>
                    <PromptInputActionAddAttachments />
                  </PromptInputActionMenuContent>
                </PromptInputActionMenu>
                <SpeechInput
                  className='shrink-0'
                  onTranscriptionChange={handleTranscriptionChange}
                  size='icon-sm'
                  variant='ghost'
                />
                <PromptInputButton onClick={toggleWebSearch} variant={useWebSearch ? 'default' : 'ghost'}>
                  <GlobeIcon size={16} />
                  <span>Search</span>
                </PromptInputButton>
              </PromptInputTools>
              <PromptInputSubmit disabled={isSubmitDisabled} onStop={isGenerating ? stop : undefined} status={status} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}
