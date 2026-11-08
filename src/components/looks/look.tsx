import { Component } from 'react';
import Tags from '../tags/tags';
import './look.css';
import LookModel, { LookProps } from './lookModel';
import { AddLookToIndex, GetLook } from './looks';
import { nameFromDate } from './lookName';
import { writeJson } from '../util/storage';
import { EditText, onSaveProps } from 'react-edit-text';
import 'react-edit-text/dist/index.css';
import PhotoPicker from '../photos/photopicker';
import { LookOccurrence } from './lookOccurrence';
import Products from '../products/products';

interface LookState {
    name? : string,
    setText: { (value: React.SetStateAction<string>): void; }
}

export default class Look extends Component<LookProps> implements LookModel {

    static Looks : { [id: string] : Look } = {};

    // The most recently constructed Look, whichever route created it.
    static #current: Look;
    static get Current() { return Look.#current; }

    private _id : string;
    name?: string;

    created: Date;
    instances : LookOccurrence[] = [];

    state : LookState = {
        name: '',
        setText: this.setText.bind(this)
    };

    private setText(value: React.SetStateAction<string>) {
        this.name = value.toString();
        this.setState({
            name: value.toString()
        });
    }

    get id() { return this._id; }

    get storageKey() {
        return `${this._id}`;
    }
    render() {
        return <div className="look page">
            <div role="heading" aria-level={1} onClick={this.openNameEditor}>
                <EditText
                    name='textbox'
                    className='look-title'
                    inputClassName='look-title'
                    value={this.name}
                    showEditButton
                    editButtonProps={{ 'aria-label': 'Edit name', title: 'Edit name' }}
                    onChange={(e) => this.handleChange(e, this.state.setText)}
                    onSave={this.handleSave.bind(this)}
                />
            </div>
            <Tags parentTypeName='look' parentId={this._id} />
            <section className="section" aria-labelledby="look-photos-title">
                <div className="section-header">
                    <h2 className="section-title" id="look-photos-title">Photos</h2>
                    <PhotoPicker />
                </div>
                <LookOccurrence look={this} />
            </section>
            <section className="section" aria-labelledby="look-products-title">
                <Products look={this} headingId="look-products-title" />
            </section>
        </div>
    }

    // With showEditButton, react-edit-text only enters edit mode from its button, so a tap on the title text is forwarded to it.
    openNameEditor = (e: React.MouseEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).classList.contains('look-title')) {
            e.currentTarget.querySelector<HTMLButtonElement>('button[aria-label="Edit name"]')?.click();
        }
    };

    handleChange =(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, setFn: { (value: React.SetStateAction<string>): void; (value: React.SetStateAction<string>): void; (value: React.SetStateAction<string>): void; (arg0: any): void; }) => {
      if(setFn) setFn(e.target.value);
    };

    handleSave(props: onSaveProps) {
        // A blank title would leave nothing to tap to edit it again.
        if (!this.name?.trim()) {
            this.setText(nameFromDate(this.created));
        }
        this.save();
    }

    constructor(options: LookProps) {
        super(options);

        Look.#current = this;

        if(options.id && options.id.length > 0) {
            const stored = GetLook(options.id);
            if(stored == null) {
                throw Error(`bad look id: nothing stored under '${options.id}'`);
            }

            this._id = options.id;
            this.created = stored.created;
            this.applyName(stored.name || nameFromDate(this.created));

            Look.Looks[this._id] = this;
        } else {
            this._id = crypto.randomUUID();
            this.created = options.created ?? new Date();
            this.applyName(options.name || nameFromDate(this.created));

            Look.Looks[this._id] = this;
            AddLookToIndex(this._id);

            this.save();
        }
    }

    // name is mirrored into state so the title can render before mount; setText keeps them in step afterwards.
    private applyName(name: string) {
        this.name = name;
        this.state = {
            name,
            setText: this.state.setText
        };
    }

    private save() {

        const storageObject : LookModel = {
            id: this._id,
            name: this.name,
            created: this.created
        };
        writeJson(this.storageKey, storageObject);
    }
}
