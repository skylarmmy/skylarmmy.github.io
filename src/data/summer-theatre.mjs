const markers = ['「切磋」', '「清澈」', '「球场」', '「虔诚」', '（落幕）'];

function group(className, children) {
  return { type: 'element', tagName: 'div', properties: { className: [className] }, children };
}

export const summerTheatre = {
  name: 'summer-theatre',
  element: {
    filter: ['p'],
    visit(node, context) {
      // A Markdown hard break is represented by a <br> and a formatting newline.
      // Keep only one newline so pre-wrap preserves both the line breaks and spaces.
      const children = node.children.flatMap((child, index) => {
        if (child.type === 'element' && child.tagName === 'br') {
          return [{ type: 'text', value: '\n' }];
        }
        const previous = node.children[index - 1];
        if (child.type === 'text' && previous?.type === 'element' && previous.tagName === 'br') {
          return [{ ...child, value: child.value.replace(/^\n/, '') }];
        }
        return [child];
      });
      context.setField(node, 'children', children);
    },
  },
  after(root, context) {
    const blocks = root.children;
    const boundaries = markers.map((marker) =>
      blocks.findIndex((block) => block.type === 'element' && context.textContent(block).trim() === marker),
    );

    if (boundaries.some((index, i) => index < 0 || (i > 0 && index <= boundaries[i - 1]))) {
      throw new Error('The summer-theatre layout requires the four scene markers and the closing marker in order.');
    }

    const scenes = boundaries.slice(0, -1).map((start, index) =>
      group('theatre-scene', blocks.slice(start, boundaries[index + 1])),
    );
    context.setField(root, 'children', [
      group('theatre-opening', blocks.slice(0, boundaries[0])),
      group('theatre-scenes', scenes),
      group('theatre-closing', blocks.slice(boundaries.at(-1))),
    ]);
  },
};
