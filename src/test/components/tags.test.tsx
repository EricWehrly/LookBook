import React from 'react';
import { fireEvent, render, screen, testUtils } from '../test-utils';
import Tags from '../../components/tags/tags';

const addTagInput = () => screen.getByRole('textbox', { name: 'Add tag' });

const typeTag = (value: string, key: 'Enter' | 'blur' = 'Enter') => {
  fireEvent.change(addTagInput(), { target: { value } });
  if (key === 'Enter') {
    fireEvent.keyDown(addTagInput(), { key: 'Enter' });
  } else {
    fireEvent.blur(addTagInput());
  }
};

describe('Tags', () => {
  beforeEach(() => {
    testUtils.clearStorage();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders an empty tag group with the add input and no chips', () => {
    const { container } = render(<Tags parentTypeName="look" parentId="p1" />);

    expect(screen.getByRole('group', { name: 'Tags' })).toBeInTheDocument();
    expect(addTagInput()).toBeInTheDocument();
    expect(container.querySelectorAll('.tag')).toHaveLength(0);
  });

  test('renders tags passed through props', () => {
    render(<Tags parentTypeName="look" parentId="p1" tags={['a', 'b']} />);

    expect(screen.getByText('a')).toBeInTheDocument();
    expect(screen.getByText('b')).toBeInTheDocument();
  });

  test('loads tags previously stored for the parent', () => {
    testUtils.setMockStorageData('p1.tags', ['saved']);

    render(<Tags parentTypeName="look" parentId="p1" />);

    expect(screen.getByText('saved')).toBeInTheDocument();
  });

  test('tags from props win over stored tags', () => {
    testUtils.setMockStorageData('p1.tags', ['saved']);

    render(<Tags parentTypeName="look" parentId="p1" tags={['explicit']} />);

    expect(screen.getByText('explicit')).toBeInTheDocument();
    expect(screen.queryByText('saved')).not.toBeInTheDocument();
  });

  test('does not load tags stored for another parent', () => {
    testUtils.setMockStorageData('other.tags', ['theirs']);

    render(<Tags parentTypeName="look" parentId="p1" />);

    expect(screen.queryByText('theirs')).not.toBeInTheDocument();
  });

  test('ignores corrupt stored tags', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('p1.tags', '{nope');

    const { container } = render(<Tags parentTypeName="look" parentId="p1" />);

    expect(container.querySelectorAll('.tag')).toHaveLength(0);
  });

  test('ignores stored tags that are not a list, and drops non-string entries', () => {
    testUtils.setMockStorageData('p1.tags', { a: 1 });
    testUtils.setMockStorageData('p2.tags', ['ok', 3, null]);

    const first = render(<Tags parentTypeName="look" parentId="p1" />);
    expect(first.container.querySelectorAll('.tag')).toHaveLength(0);
    first.unmount();

    const second = render(<Tags parentTypeName="product" parentId="p2" />);
    expect(second.container.querySelectorAll('.tag')).toHaveLength(1);
    expect(screen.getByText('ok')).toBeInTheDocument();
  });

  test('Enter adds the typed tag, persists it and clears the input', () => {
    render(<Tags parentTypeName="look" parentId="p1" />);

    typeTag('  evening  ');

    expect(screen.getByText('evening')).toBeInTheDocument();
    expect(testUtils.getMockStorageData('p1.tags')).toEqual(['evening']);
    expect(addTagInput()).toHaveValue('');
  });

  test('leaving the input commits a non-empty draft', () => {
    render(<Tags parentTypeName="look" parentId="p1" />);

    typeTag('brunch', 'blur');

    expect(screen.getByText('brunch')).toBeInTheDocument();
    expect(testUtils.getMockStorageData('p1.tags')).toEqual(['brunch']);
  });

  test('an empty or blank draft adds nothing', () => {
    const { container } = render(<Tags parentTypeName="look" parentId="p1" />);

    typeTag('   ');
    typeTag('', 'blur');

    expect(container.querySelectorAll('.tag')).toHaveLength(0);
    expect(testUtils.getMockStorageData('p1.tags')).toBeNull();
  });

  test('a duplicate tag is cleared from the input and changes nothing', () => {
    render(<Tags parentTypeName="look" parentId="p1" tags={['evening']} />);

    typeTag('evening');

    expect(screen.getAllByText('evening')).toHaveLength(1);
    expect(addTagInput()).toHaveValue('');
    expect(testUtils.getMockStorageData('p1.tags')).toBeNull();
  });

  test('the remove button drops the tag and persists the change', () => {
    testUtils.setMockStorageData('p1.tags', ['a', 'b']);
    render(<Tags parentTypeName="look" parentId="p1" />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove tag a' }));

    expect(screen.queryByText('a')).not.toBeInTheDocument();
    expect(screen.getByText('b')).toBeInTheDocument();
    expect(testUtils.getMockStorageData('p1.tags')).toEqual(['b']);
  });

  test('keeps the added tag on screen when storage rejects the write', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota exceeded', 'QuotaExceededError');
    });
    render(<Tags parentTypeName="look" parentId="p1" />);

    typeTag('kept');

    expect(screen.getByText('kept')).toBeInTheDocument();
  });
});
