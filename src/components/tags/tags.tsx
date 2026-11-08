import { Component } from "react";
import { readJson, writeJson } from "../util/storage";
import './tags.css';

export type TagParentType = 'look' | 'product';

interface TagProps {
    parentTypeName: TagParentType,
    parentId: string,
    tags? : string[]
}

interface TagState {
    tags : string[],
    draft : string
}

export default class Tags extends Component<TagProps, TagState> {

    private get storageKey() {
        return `${this.props.parentId}.tags`;
    }

    render() {

        const tagElements = this.state.tags.map(tag =>
            <span key={tag} className="tag">
                {tag}
                <button type="button" className="tag-remove" aria-label={`Remove tag ${tag}`}
                    onClick={() => this.removeTag(tag)}>&times;</button>
            </span>
        );

        return <div className="tags" role="group" aria-label="Tags">
            {tagElements}
            <input className="tag-input" type="text" aria-label="Add tag" placeholder="+ Add tag"
                enterKeyHint="done" autoComplete="off" maxLength={40}
                value={this.state.draft}
                onChange={(e) => this.setState({ draft: e.target.value })}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        this.addTag();
                    }
                }}
                onBlur={() => this.addTag()} />
        </div>
    }

    addTag() {

        const name = this.state.draft.trim();
        if(!name) {
            return;
        }
        this.setState({ draft: '' });
        if(this.state.tags.includes(name)) {
            return;
        }
        this.saveTags([...this.state.tags, name]);
    }

    removeTag(name: string) {
        this.saveTags(this.state.tags.filter(tag => tag !== name));
    }

    private saveTags(tags: string[]) {
        this.setState({ tags });
        writeJson(this.storageKey, tags);
    }

    constructor(props : TagProps) {

        super(props);

        // Explicit props win over what was stored; setState is not available before mount.
        const stored = readJson<unknown>(this.storageKey);
        this.state = {
            tags: Array.isArray(props.tags) ? props.tags
                : Array.isArray(stored) ? stored.filter((t): t is string => typeof t === 'string')
                : [],
            draft: ''
        };
    }
}
